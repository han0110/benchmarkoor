package blocklog

import (
	"encoding/json"
	"slices"
)

// hashQueues holds the tests and logs of a blockHash that several tests
// replay. The head of each queue stays in pendingHashes or unmatched, so a
// blockHash that only one test uses never reaches these maps. All methods
// expect the caller to hold collector.mu.
type hashQueues struct {
	pendingTests  map[string][]string          // blockHash -> tests registered after the pending one
	unmatchedLogs map[string][]json.RawMessage // blockHash -> logs that arrived after the unmatched one
}

// queuePending queues testName behind the test that already waits for
// blockHash. It returns false when no test waits.
func (c *collector) queuePending(testName, blockHash string) bool {
	if _, pending := c.pendingHashes[blockHash]; !pending {
		return false
	}

	if c.queued.pendingTests == nil {
		c.queued.pendingTests = make(map[string][]string)
	}

	c.queued.pendingTests[blockHash] = append(c.queued.pendingTests[blockHash], testName)

	return true
}

// promotePending moves the next queued test of blockHash into pendingHashes.
func (c *collector) promotePending(blockHash string) {
	tests := c.queued.pendingTests[blockHash]
	if len(tests) == 0 {
		return
	}

	c.pendingHashes[blockHash] = tests[0]
	c.queued.pendingTests[blockHash] = tests[1:]

	if len(tests) == 1 {
		delete(c.queued.pendingTests, blockHash)
	}
}

// queueUnmatched queues payload behind the log of blockHash that already
// waits for a test. It returns the payload that stays in unmatched.
func (c *collector) queueUnmatched(blockHash string, payload json.RawMessage) json.RawMessage {
	head, ok := c.unmatched[blockHash]
	if !ok {
		return payload
	}

	if c.queued.unmatchedLogs == nil {
		c.queued.unmatchedLogs = make(map[string][]json.RawMessage)
	}

	c.queued.unmatchedLogs[blockHash] = append(c.queued.unmatchedLogs[blockHash], payload)

	return head
}

// promoteUnmatched moves the next queued log of blockHash into unmatched.
func (c *collector) promoteUnmatched(blockHash string) {
	logs := c.queued.unmatchedLogs[blockHash]
	if len(logs) == 0 {
		return
	}

	c.unmatched[blockHash] = logs[0]
	c.queued.unmatchedLogs[blockHash] = logs[1:]

	if len(logs) == 1 {
		delete(c.queued.unmatchedLogs, blockHash)
	}
}

// ReleaseBlockHash drops the pending registration of testName, so a test
// that shares blockHash is no longer held behind it. It does nothing when
// testName does not wait for blockHash.
func (c *collector) ReleaseBlockHash(testName, blockHash string) {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.pendingHashes[blockHash] == testName {
		delete(c.pendingHashes, blockHash)
		c.promotePending(blockHash)

		return
	}

	tests := c.queued.pendingTests[blockHash]

	index := slices.Index(tests, testName)
	if index < 0 {
		return
	}

	if len(tests) == 1 {
		delete(c.queued.pendingTests, blockHash)

		return
	}

	c.queued.pendingTests[blockHash] = slices.Delete(slices.Clone(tests), index, index+1)
}

// Copies of parts of the block logs dashboard in ../../block-logs-dashboard, made generic for the estimate pages.
// The copies keep the upstream dashboard files unchanged.
import { useState, useRef, useEffect } from 'react'
import { Tab, TabGroup, TabList, TabPanels } from '@headlessui/react'
import clsx from 'clsx'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import type { SortOrder, TestCategory } from '../../block-logs-dashboard/types'
import { ALL_CATEGORIES, CATEGORY_COLORS } from '../../block-logs-dashboard/utils/colors'
import { percentile } from '../../block-logs-dashboard/utils/statistics'
import type { CategoryGroup } from '../utils/rows'

const CATEGORY_OPTIONS: { value: TestCategory; label: string }[] = [
  // EVM Instructions
  { value: 'arithmetic', label: 'Arithmetic' },
  { value: 'memory', label: 'Memory' },
  { value: 'storage', label: 'Storage' },
  { value: 'stack', label: 'Stack' },
  { value: 'control', label: 'Control' },
  { value: 'keccak', label: 'Keccak' },
  { value: 'log', label: 'Log' },
  { value: 'account', label: 'Account' },
  { value: 'call', label: 'Call' },
  { value: 'context', label: 'Context' },
  { value: 'system', label: 'System' },
  // Precompiles
  { value: 'bn128', label: 'BN128' },
  { value: 'bls', label: 'BLS' },
  { value: 'precompile', label: 'Precompile' },
  // Other
  { value: 'scenario', label: 'Scenario' },
  { value: 'other', label: 'Other' },
]

interface CategoryFilterProps {
  /** The selected categories, empty for all of them. */
  categories: TestCategory[]
  /** Tests per category, which the menu lists beside each one and hides where none. */
  breakdown: Record<TestCategory, number>
  onChange: (categories: TestCategory[]) => void
}

/** The category menu of a dashboard filter bar. */
export function CategoryFilter({ categories, breakdown, onChange }: CategoryFilterProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleCategory = (category: TestCategory) => {
    const currentCategories = categories
    const validCategories = currentCategories.filter((c) => ALL_CATEGORIES.includes(c as TestCategory))

    if (currentCategories.length === 0) {
      // Currently "all" selected, switching to exclude one category
      onChange(ALL_CATEGORIES.filter((c) => c !== category))
    } else if (validCategories.length === 0) {
      // Currently "none" selected, start fresh with just this category
      onChange([category])
    } else if (currentCategories.includes(category)) {
      // Remove from selection
      const newCategories = currentCategories.filter((c) => c !== category)
      if (newCategories.length === 0) {
        // All categories unchecked, switch to "none" mode
        onChange(['__none__' as TestCategory])
      } else {
        onChange(newCategories)
      }
    } else {
      // Add to selection
      const newCategories = [...validCategories, category]
      // If all categories are now selected, switch back to empty (meaning "all")
      if (newCategories.length === ALL_CATEGORIES.length) {
        onChange([])
      } else {
        onChange(newCategories)
      }
    }
  }

  const selectAll = () => {
    onChange([])
  }

  const selectNone = () => {
    // Set to a single fake category that won't match anything
    // This effectively filters out everything
    onChange(['__none__' as TestCategory])
  }

  // Check if a category is a valid one (not the special '__none__' marker)
  const isValidCategory = (cat: string): cat is TestCategory => ALL_CATEGORIES.includes(cat as TestCategory)

  const getSelectedValidCategories = () => categories.filter(isValidCategory)

  const getCategoryLabel = () => {
    const validCategories = getSelectedValidCategories()
    if (categories.length === 0) {
      return 'All Categories'
    }
    if (validCategories.length === 0) {
      return 'None'
    }
    if (validCategories.length === 1) {
      const cat = CATEGORY_OPTIONS.find((o) => o.value === validCategories[0])
      return cat?.label ?? validCategories[0]
    }
    return `${validCategories.length} categories`
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 dark:text-gray-400">Category:</span>
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center gap-2 rounded-sm border border-gray-300 bg-white px-3 py-1.5 text-left text-sm dark:border-gray-600 dark:bg-gray-700"
        >
          {getSelectedValidCategories().length === 1 && (
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[getSelectedValidCategories()[0]] }}
            />
          )}
          <span className="text-gray-900 dark:text-gray-100">{getCategoryLabel()}</span>
          <ChevronDown className="size-4 text-gray-400" />
        </button>

        {isDropdownOpen && (
          <div className="absolute z-20 mt-1 w-56 rounded-sm border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-600 dark:bg-gray-700">
            {/* Select All / None buttons */}
            <div className="flex gap-2 border-b border-gray-200 px-3 py-2 dark:border-gray-600">
              <button
                onClick={selectAll}
                className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                All
              </button>
              <span className="text-gray-300 dark:text-gray-600">|</span>
              <button
                onClick={selectNone}
                className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                None
              </button>
            </div>

            {/* Category checkboxes */}
            <div className="max-h-64 overflow-y-auto">
              {CATEGORY_OPTIONS.filter((option) => (breakdown[option.value]) > 0).map((option) => {
                const isSelected = categories.length === 0 || categories.includes(option.value)
                const count = breakdown[option.value]
                const hasNoneSelected = categories.length > 0 && getSelectedValidCategories().length === 0

                return (
                  <label
                    key={option.value}
                    className="flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-600"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected && !hasNoneSelected}
                      onChange={() => toggleCategory(option.value)}
                      className="rounded-xs border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600"
                    />
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[option.value] }}
                    />
                    <span className="flex-1 text-sm text-gray-900 dark:text-gray-100">{option.label}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{count}</span>
                  </label>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

interface ThroughputRangeFilterProps {
  min?: number
  max?: number
  /** The largest throughput of the data, which is the far end of the sliders. Without one, the fields alone remain. */
  limit?: number
  onChange: (range: { minThroughput?: number; maxThroughput?: number }) => void
}

/** The throughput range of a dashboard filter bar, two fields and a pair of sliders between them. */
export function ThroughputRangeFilter({ min, max, limit, onChange }: ThroughputRangeFilterProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 dark:text-gray-400">MGas/s:</span>
      <input
        type="number"
        placeholder="Min"
        value={min ?? ''}
        onChange={(e) => onChange({ minThroughput: e.target.value ? Number(e.target.value) : undefined })}
        className="w-16 rounded-sm border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      />
      {limit !== undefined && (
        <div className="relative flex w-32 items-center">
          <input
            type="range"
            min={0}
            max={Math.ceil(limit)}
            step={1}
            value={min ?? 0}
            onChange={(e) => {
              const val = Number(e.target.value)
              const maxVal = max ?? Math.ceil(limit)
              onChange({ minThroughput: val > 0 ? Math.min(val, maxVal) : undefined })
            }}
            className="pointer-events-none absolute h-1 w-full appearance-none rounded-sm bg-gray-200 dark:bg-gray-600 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:hover:bg-blue-600"
          />
          <input
            type="range"
            min={0}
            max={Math.ceil(limit)}
            step={1}
            value={max ?? Math.ceil(limit)}
            onChange={(e) => {
              const val = Number(e.target.value)
              const minVal = min ?? 0
              onChange({ maxThroughput: Math.max(val, minVal) })
            }}
            className="pointer-events-none absolute h-1 w-full appearance-none rounded-sm bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:hover:bg-blue-600"
          />
        </div>
      )}
      <input
        type="number"
        placeholder="Max"
        value={max ?? ''}
        onChange={(e) => onChange({ maxThroughput: e.target.value ? Number(e.target.value) : undefined })}
        className="w-16 rounded-sm border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      />
    </div>
  )
}

export interface DashboardTabOption<T extends string> {
  value: T
  label: string
  icon: React.ReactNode
}

interface DashboardTabsProps<T extends string> {
  tabs: DashboardTabOption<T>[]
  activeTab: T
  onTabChange: (tab: T) => void
  children: React.ReactNode
}

export function DashboardTabs<T extends string>({ tabs, activeTab, onTabChange, children }: DashboardTabsProps<T>) {
  const tabIndex = Math.max(0, tabs.findIndex((t) => t.value === activeTab))

  const handleTabChange = (index: number) => {
    onTabChange(tabs[index].value)
  }

  return (
    <TabGroup key={activeTab} selectedIndex={tabIndex} onChange={handleTabChange}>
      <TabList className="flex border-b border-gray-200 dark:border-gray-700">
        {tabs.map((tab) => (
          <Tab
            key={tab.value}
            className={({ selected }) =>
              clsx(
                'flex cursor-pointer items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus:outline-hidden',
                selected
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              )
            }
          >
            {tab.icon}
            {tab.label}
          </Tab>
        ))}
      </TabList>
      <TabPanels className="p-4">
        {children}
      </TabPanels>
    </TabGroup>
  )
}

const PAGE_SIZE_OPTIONS = [20, 50, 100]

interface SortHeaderProps<F extends string> {
  label: string
  field: F
  currentSort: F
  currentOrder: SortOrder
  onSort: (field: F, order: SortOrder) => void
  align?: 'left' | 'right'
}

/** A column header that sorts the table on its field, descending first. */
export function SortHeader<F extends string>({ label, field, currentSort, currentOrder, onSort, align = 'left' }: SortHeaderProps<F>) {
  const isActive = currentSort === field
  const nextOrder: SortOrder = isActive && currentOrder === 'desc' ? 'asc' : 'desc'

  return (
    <button
      onClick={() => onSort(field, nextOrder)}
      className={clsx(
        'flex items-center gap-1 font-medium',
        align === 'right' ? 'ml-auto' : '',
        isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'
      )}
    >
      {label}
      {isActive && (currentOrder === 'asc' ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />)}
    </button>
  )
}

interface PageControlsProps {
  currentPage: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

/** The page size and the page of a dashboard table, shown above and below it. */
export function PageControls({ currentPage, pageSize, total, onPageChange, onPageSizeChange }: PageControlsProps) {
  const startItem = (currentPage - 1) * pageSize + 1
  const endItem = Math.min(currentPage * pageSize, total)

  return (
    <div className="flex items-center justify-between bg-gray-50 px-4 py-3 dark:bg-gray-800/50">
      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
        <span>Show</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="rounded-sm border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>per page</span>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">
        {startItem}-{endItem} of {total}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={Math.ceil(total / pageSize)}
        onPageChange={onPageChange}
      />
    </div>
  )
}
interface PercentileCardProps {
  label: string
  value: string
}

function PercentileCard({ label, value }: PercentileCardProps) {
  return (
    <div className="rounded-sm bg-gray-50 px-3 py-2 dark:bg-gray-700/50">
      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
      <div className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">{value}</div>
    </div>
  )
}

interface PercentileCardsProps {
  title: string
  /** The figures, sorted ascending. */
  sorted: number[]
  format: (value: number) => string
}

/** The percentile grid of a distribution tab, from the fifth to the ninety-ninth. */
export function PercentileCards({ title, sorted, format }: PercentileCardsProps) {
  return (
    <div className="rounded-sm border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <h4 className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">
        {title}
      </h4>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
        <PercentileCard label="P5" value={format(percentile(sorted, 5))} />
        <PercentileCard label="P10" value={format(percentile(sorted, 10))} />
        <PercentileCard label="P25" value={format(percentile(sorted, 25))} />
        <PercentileCard label="P50 (Median)" value={format(percentile(sorted, 50))} />
        <PercentileCard label="P75" value={format(percentile(sorted, 75))} />
        <PercentileCard label="P90" value={format(percentile(sorted, 90))} />
        <PercentileCard label="P95" value={format(percentile(sorted, 95))} />
        <PercentileCard label="P99" value={format(percentile(sorted, 99))} />
      </div>
    </div>
  )
}

interface CategorySummaryProps {
  title?: string
  groups: CategoryGroup[]
  format: (value: number) => string
}

/** The per category table of a distribution tab, absent where the data holds no category. */
export function CategorySummary({ title = 'Category Summary', groups, format }: CategorySummaryProps) {
  if (groups.length === 0) return null

  return (
    <div className="rounded-sm border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <h4 className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">
        {title}
      </h4>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-300">
                Category
              </th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                Count
              </th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                Min
              </th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                Median
              </th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                Avg
              </th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                Max
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {groups.map((cat) => (
              <tr key={cat.category}>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[cat.category] }}
                    />
                    <span className="text-sm capitalize text-gray-900 dark:text-gray-100">
                      {cat.category}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-gray-600 dark:text-gray-400">
                  {cat.count}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-gray-600 dark:text-gray-400">
                  {format(cat.min)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-gray-900 dark:text-gray-100">
                  {format(cat.median)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-gray-600 dark:text-gray-400">
                  {format(cat.avg)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-gray-600 dark:text-gray-400">
                  {format(cat.max)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

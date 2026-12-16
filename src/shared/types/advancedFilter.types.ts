/** Control rendered for one Advanced Filter field */
export type FilterFieldType =
  'text' | 'select' | 'multiselect' | 'date' | 'daterange' | 'datetime' | 'datetime_range'

export interface FilterOption {
  label: string
  value: string | number | boolean
}

export type FilterValue =
  | string
  | number
  | boolean
  | Date
  | (string | number | boolean)[]
  | [Date | null, Date | null]
  | null

/** Applied filter values, one entry per configured field key */
export type FilterValues = Record<string, FilterValue>

export interface FilterFieldConfig {
  /** Unique; becomes the property name in emitted values */
  key: string
  type: FilterFieldType
  label: string
  placeholder?: string
  /** Required for 'select' and 'multiselect' */
  options?: FilterOption[]
  /** Default 'label' */
  optionLabel?: string
  /** Default 'value' */
  optionValue?: string
  /** Value restored on Reset; empty value when omitted */
  defaultValue?: FilterValue
  /** Search box inside select / multiselect panels */
  filterable?: boolean
  minDate?: Date
  maxDate?: Date
  /** Default 'dd/mm/yy' */
  dateFormat?: string
  disabled?: boolean
  /** Grid columns when the drawer body is 640px or wider; default 1 */
  colSpan?: 1 | 2
}

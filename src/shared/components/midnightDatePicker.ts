import type { Component } from 'vue'
import DatePicker from 'primevue/datepicker'

interface PickerInternals {
  methods: { formatTime: (this: unknown, date: Date | null) => string }
}

const { formatTime } = (DatePicker as unknown as PickerInternals).methods

/** PrimeVue's picker, except that the midnight hour reads 00 rather than 12 on the 12-hour clock. */
export const MidnightDatePicker: Component = {
  extends: DatePicker,
  methods: {
    formatTime(this: unknown, date: Date | null): string {
      const text = formatTime.call(this, date)
      return date?.getHours() === 0 ? text.replace(/^12/, '00') : text
    },
  },
  computed: {
    formattedCurrentHour(this: { currentHour: number }): string {
      return String(this.currentHour).padStart(2, '0')
    },
  },
}

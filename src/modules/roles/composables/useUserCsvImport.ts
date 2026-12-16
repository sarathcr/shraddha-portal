import { ref, type Ref } from 'vue'
import axios from 'axios'
import { parseUserCsvPreview, UserCsvError, type UserImportRow } from '../utils/userImport'
import { uploadUsersCsv } from '../services/userImportService'
import type {
  UserCsvRowValidationError,
  UserCsvUploadResponse,
  UserCsvValidationErrorResponse,
} from '../types/userCsvUpload.types'

export interface UserCsvImportState {
  importFileError: Ref<string | null>
  importRows: Ref<UserImportRow[]>
  selectedImportFile: Ref<File | null>
  importSuccess: Ref<UserCsvUploadResponse | null>
  importValidationErrors: Ref<UserCsvRowValidationError[]>
  importFailure: Ref<string | null>
  isPreparingImport: Ref<boolean>
  isSubmittingImport: Ref<boolean>
  resetImport: (fileError?: string | null) => void
  handleCsvFileChange: (event: Event) => Promise<void>
  submitImport: () => Promise<boolean>
}

/** State and actions for previewing a users CSV and uploading it to the import API. */
export const useUserCsvImport = (): UserCsvImportState => {
  const importFileError = ref<string | null>(null)
  const importRows = ref<UserImportRow[]>([])
  const selectedImportFile = ref<File | null>(null)
  const importSuccess = ref<UserCsvUploadResponse | null>(null)
  const importValidationErrors = ref<UserCsvRowValidationError[]>([])
  const importFailure = ref<string | null>(null)
  const isPreparingImport = ref(false)
  const isSubmittingImport = ref(false)

  const clearResults = (): void => {
    importRows.value = []
    importSuccess.value = null
    importValidationErrors.value = []
    importFailure.value = null
  }

  const resetImport = (fileError: string | null = null): void => {
    clearResults()
    selectedImportFile.value = null
    importFileError.value = fileError
  }

  const handleCsvFileChange = async (event: Event): Promise<void> => {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    selectedImportFile.value = file
    clearResults()
    importFileError.value = null
    if (!file.name.toLowerCase().endsWith('.csv')) {
      importFileError.value = 'Choose a .csv file to continue.'
      return
    }
    isPreparingImport.value = true
    try {
      importRows.value = parseUserCsvPreview(await file.text())
    } catch (error) {
      importFileError.value =
        error instanceof UserCsvError || error instanceof Error
          ? error.message
          : 'The CSV could not be prepared for review.'
    } finally {
      isPreparingImport.value = false
    }
  }

  /** Uploads the selected file; resolves true when the server accepted it. */
  const submitImport = async (): Promise<boolean> => {
    const file = selectedImportFile.value
    if (isSubmittingImport.value || importSuccess.value) return false
    if (!file || !importRows.value.length) {
      // Keep the reason from an invalid file; otherwise no file has been chosen yet
      importFileError.value ??= 'Choose a CSV file to import.'
      return false
    }
    isSubmittingImport.value = true
    importFailure.value = null
    importValidationErrors.value = []
    try {
      importSuccess.value = await uploadUsersCsv(file)
      return true
    } catch (error) {
      const response = axios.isAxiosError(error) ? error.response : undefined
      const responseData = response?.data as Partial<UserCsvValidationErrorResponse> | undefined
      if (response?.status === 422 && Array.isArray(responseData?.errors)) {
        importValidationErrors.value = responseData.errors
      } else {
        importFailure.value =
          responseData?.message ||
          (error instanceof Error ? error.message : null) ||
          'The CSV upload failed. Try again.'
      }
      return false
    } finally {
      isSubmittingImport.value = false
    }
  }

  return {
    importFileError,
    importRows,
    selectedImportFile,
    importSuccess,
    importValidationErrors,
    importFailure,
    isPreparingImport,
    isSubmittingImport,
    resetImport,
    handleCsvFileChange,
    submitImport,
  }
}

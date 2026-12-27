import { iconOk, iconClose, iconDanger } from '../icons'

export interface ModalButton<T> {
  icon: string
  label: string
  value: T
  /** Renders the button in the destructive red colour (e.g. for store scene). */
  danger?: boolean
}

export const buttonOk: ModalButton<true> = {
  icon: iconOk,
  label: 'Ok',
  value: true,
}

export const buttonYes: ModalButton<true> = {
  icon: iconOk,
  label: 'Yes',
  value: true,
}

export const buttonNo: ModalButton<false> = {
  icon: iconClose,
  label: 'No',
  value: false,
}

export const buttonCancel: ModalButton<null> = {
  icon: iconClose,
  label: 'Cancel',
  value: null,
}

/** A destructive red confirm button (used for scene store, which is final). */
export const buttonDanger: ModalButton<true> = {
  icon: iconDanger,
  label: 'Save',
  value: true,
  danger: true,
}

export const yesNo = [buttonYes, buttonNo]
export const okCancel = [buttonOk, buttonCancel]

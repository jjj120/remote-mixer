import { ComponentType, PropsWithChildren, useSyncExternalStore } from 'react'

export interface OverlayProps {
  onClose?: () => void
}

let currentOverlays: ComponentType<OverlayProps>[] = []
const listeners = new Set<() => void>()
const overlayKeys = new WeakMap<ComponentType<OverlayProps>, number>()
const dismissFns = new Map<ComponentType<OverlayProps>, () => void>()
let nextOverlayKey = 0

function notify() {
  listeners.forEach(listener => listener())
}

export function addOverlay(
  component: ComponentType<OverlayProps>,
  dismiss?: () => void
) {
  overlayKeys.set(component, nextOverlayKey++)
  currentOverlays = [...currentOverlays, component]
  if (dismiss) dismissFns.set(component, dismiss)
  notify()
}

export function removeOverlay(component: ComponentType<OverlayProps>) {
  currentOverlays = currentOverlays.filter(it => it !== component)
  dismissFns.delete(component)
  notify()
}

export function hasActiveOverlays(): boolean {
  return currentOverlays.length > 0
}

// Close the topmost overlay on Escape. Only overlays that registered a dismiss
// handler (i.e. are dismissible) are closed; forced-choice modals are left open.
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    const top = currentOverlays[currentOverlays.length - 1]
    if (!top) return
    const dismiss = dismissFns.get(top)
    if (dismiss) {
      dismiss()
      event.preventDefault()
    }
  })
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

export const OverlayContainer = ({ children }: PropsWithChildren) => {
  const overlays = useSyncExternalStore(subscribe, () => currentOverlays)

  return (
    <>
      {children}
      {overlays.map(Overlay => (
        <Overlay
          key={overlayKeys.get(Overlay)}
          onClose={() => removeOverlay(Overlay)}
        />
      ))}
    </>
  )
}

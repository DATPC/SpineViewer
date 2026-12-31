declare module spine {
  interface Skeleton {
    setAttachment(slotName: string, attachmentName: string | null): void
  }
}
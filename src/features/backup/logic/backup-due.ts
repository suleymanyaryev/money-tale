const aDay = 24 * 60 * 60 * 1000

export const isOfferDue = (rowsEntered: boolean, lastBackupAt: string | undefined, now: Date) =>
  rowsEntered && (lastBackupAt === undefined || now.getTime() - Date.parse(lastBackupAt) > aDay)

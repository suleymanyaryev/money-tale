/** Enter with Cmd or Ctrl is a shortcut of the app, which keeps what is typed itself. */
export const isAppEnter = (event: { key: string; metaKey: boolean; ctrlKey: boolean }) =>
  event.key === 'Enter' && (event.metaKey || event.ctrlKey)

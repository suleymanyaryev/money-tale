let leaving = false

/** For the shell, from when another page is asked for until it shows. */
export const setLeavingPage = (value: boolean) => {
  leaving = value
}

/**
 * True while another page is opening. A field of this page that is left then cannot show why its
 * text was refused, even while it is still there.
 */
export const isLeavingPage = () => leaving

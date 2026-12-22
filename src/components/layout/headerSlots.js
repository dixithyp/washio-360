// The dashboard top bar has two empty "slots" (title on the left, page buttons on the right).
// DashboardLayout provides them; PageHeader fills them, so every page's title and
// main buttons sit in the top bar on desktop.
import { createContext } from 'react'

export const HeaderSlotsContext = createContext(null)

import { createContext, useContext } from 'react'
export const SessionContext = createContext({session:null,enabled:false})
export function useStationSession() { return useContext(SessionContext) }

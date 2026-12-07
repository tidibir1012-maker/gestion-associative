import { useContext } from 'react'
import { AssociationContext } from '../context/AssociationContext.jsx'

export function useAssociation() {
  const association = useContext(AssociationContext)
  if (!association) throw new Error('useAssociation doit être utilisé dans AssociationContext.')
  return association
}

import { ManuscriptTree } from '../components/ManuscriptTree'
import { RightDrawer, type RightTab } from '../components/RightDrawer'
import { StoryEditorCanvas } from '../components/StoryEditorCanvas'
import { useStudio } from '../context/studioStore'

interface StoryStudioScreenProps {
  leftOpen: boolean
  rightOpen: boolean
  rightTab: RightTab
  setRightTab: (tab: RightTab) => void
  onOpenRightDrawer: () => void
}

export function StoryStudioScreen({
  leftOpen,
  rightOpen,
  rightTab,
  setRightTab,
  onOpenRightDrawer,
}: StoryStudioScreenProps) {
  const { state, dispatch } = useStudio()

  return (
    <>
      {leftOpen && <ManuscriptTree />}

      <StoryEditorCanvas
        key={state.activeChapterId}
        onInspectEntity={(entityId) => {
          dispatch({ type: 'SELECT_ENTITY', entityId })
          setRightTab('canon')
          onOpenRightDrawer()
        }}
      />

      {rightOpen && <RightDrawer rightTab={rightTab} setRightTab={setRightTab} />}
    </>
  )
}

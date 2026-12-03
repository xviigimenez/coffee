// The app: holds the data, saves it after every change, and switches between
// the three tabs. The roast editor opens over any tab.

import { useEffect, useRef, useState } from 'react'
import BrewsScreen from './BrewsScreen.jsx'
import LogScreen from './LogScreen.jsx'
import Notices from './Notices.jsx'
import RoastEditor from './RoastEditor.jsx'
import RoastsScreen from './RoastsScreen.jsx'
import { TabBar } from './components.jsx'
import { addBrew, addRoast, addTag, updateRoast } from './model.js'
import { loadData, protectStorage, saveData } from './storage.js'

export default function App() {
  const [{ data: initial, problem }] = useState(loadData)
  const [data, setData] = useState(initial)
  const [saveFailed, setSaveFailed] = useState(false)
  const [tab, setTab] = useState('log')
  const [editor, setEditor] = useState(null) // { roast, onDone } while the roast editor is open

  // Save after every change (not on the first render: nothing changed yet,
  // and unreadable data must not be overwritten before anything happens).
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setSaveFailed(!saveData(data))
  }, [data])

  useEffect(() => {
    protectStorage()
  }, [])

  const saveBrew = (fields) => setData((d) => addBrew(d, fields).data)

  const saveRoast = ({ newTagNames, ...fields }) => {
    let next = data
    const tagIds = [...fields.tagIds]
    for (const name of newTagNames) {
      const added = addTag(next, name)
      next = added.data
      if (added.tag) tagIds.push(added.tag.id)
    }
    let roastId = editor.roast?.id
    if (roastId) next = updateRoast(next, roastId, { ...fields, tagIds })
    else {
      const added = addRoast(next, { ...fields, tagIds })
      next = added.data
      roastId = added.roast.id
    }
    setData(next)
    editor.onDone?.(roastId)
    setEditor(null)
  }

  const showTab = (id) => {
    setTab(id)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      {/* Log stays mounted on other tabs, so a half-filled cup isn't lost. */}
      <div hidden={tab !== 'log'}>
        <LogScreen
          data={data}
          onSave={saveBrew}
          onNewRoast={(onDone) => setEditor({ roast: null, onDone })}
          notices={<Notices problem={problem} saveFailed={saveFailed} />}
        />
      </div>
      {tab === 'brews' && <BrewsScreen data={data} />}
      {tab === 'roasts' && (
        <RoastsScreen data={data} onEdit={(roast) => setEditor({ roast })} onNew={() => setEditor({ roast: null })} />
      )}
      <TabBar tab={tab} onTab={showTab} />
      {editor && (
        <RoastEditor roast={editor.roast} tags={data.tags} onSave={saveRoast} onCancel={() => setEditor(null)} />
      )}
    </div>
  )
}

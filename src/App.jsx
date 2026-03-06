import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import SequencesPage from './pages/SequencesPage.jsx'
import SequenceEditorPage from './pages/SequenceEditorPage.jsx'
import TasksPage from './pages/TasksPage.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/sequences" replace />} />
          <Route path="/sequences" element={<SequencesPage />} />
          <Route path="/sequences/:id" element={<SequenceEditorPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="*" element={<Navigate to="/sequences" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

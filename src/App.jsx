import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import SequencesPage from './pages/SequencesPage.jsx'
import SequenceEditorPage from './pages/SequenceEditorPage.jsx'
import TasksPage from './pages/TasksPage.jsx'
import ContactsPage from './pages/ContactsPage.jsx'
import ContactDetailPage from './pages/ContactDetailPage.jsx'
import PlaceholdersPage from './pages/PlaceholdersPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/tasks" replace />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/sequences" element={<SequencesPage />} />
          <Route path="/sequences/:id" element={<SequenceEditorPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/contacts/:email" element={<ContactDetailPage />} />
          <Route path="/placeholders" element={<PlaceholdersPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/tasks" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

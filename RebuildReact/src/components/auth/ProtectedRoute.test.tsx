import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import { endGuestMode, startGuestMode } from '../../guest/guestMode'

function renderAt() {
  render(
    <MemoryRouter initialEntries={['/home']}>
      <Routes>
        <Route path="/" element={<p>ログイン画面</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<p>ホーム</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('ProtectedRoute', () => {
  afterEach(() => {
    endGuestMode()
    localStorage.clear()
  })

  test('ログインしていなければ、ログイン画面へ戻す', () => {
    renderAt()
    expect(screen.getByText('ログイン画面')).toBeInTheDocument()
  })

  test('お試し中は、ログインしていなくても通す', () => {
    startGuestMode()
    renderAt()
    expect(screen.getByText('ホーム')).toBeInTheDocument()
  })
})

import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import MarkTab from './MarkTab';
import RecordsTab from './RecordsTab';
import SummaryTab from './SummaryTab';

type Tab = 'mark' | 'records' | 'summary';

export default function AttendancePage() {
  const { user, hasPermission } = useAuth();
  const canRecord = hasPermission('attendance:record');
  const personal = user?.role === 'student' || user?.role === 'parent';

  const tabs: { key: Tab; label: string }[] = [
    ...(canRecord ? [{ key: 'mark' as Tab, label: 'Mark attendance' }] : []),
    { key: 'records', label: 'Records' },
    { key: 'summary', label: personal ? 'My summary' : 'Summary' },
  ];

  const [tab, setTab] = useState<Tab>(tabs[0].key);

  return (
    <>
      <h1 className="h3 mb-3">Attendance</h1>

      <ul className="nav nav-tabs mb-3">
        {tabs.map((t) => (
          <li key={t.key} className="nav-item">
            <button className={`nav-link ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="card shadow-sm border-0">
        <div className="card-body">
          {tab === 'mark' && canRecord && <MarkTab />}
          {tab === 'records' && <RecordsTab />}
          {tab === 'summary' && <SummaryTab />}
        </div>
      </div>
    </>
  );
}
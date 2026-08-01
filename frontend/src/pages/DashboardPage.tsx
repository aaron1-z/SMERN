import { useState, FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../app/store';
import { logout } from '../features/auth/authSlice';
import { useTasks, useDashboardStats, useCreateTask, useDeleteTask, useRetryTask } from '../features/tasks/tasksApi';

export default function DashboardPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((s: RootState) => s.auth);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [title, setTitle] = useState('');

  const { data: stats } = useDashboardStats();
  const { data: tasks, isLoading } = useTasks({ search, status: status || undefined, page, limit: 10 });
  const createTask = useCreateTask();
  const deleteTask = useDeleteTask();
  const retryTask = useRetryTask();

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTask.mutate({ title });
    setTitle('');
  };

  return (
    <div style={{ maxWidth: 900, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>Welcome, {user?.name}</h2>
        <button onClick={() => dispatch(logout())}>Logout</button>
      </div>

      <div style={{ display: 'flex', gap: 12, margin: '16px 0' }}>
        {stats && Object.entries(stats).map(([k, v]) => (
          <div key={k} style={{ border: '1px solid #ddd', padding: 12, borderRadius: 6, flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 'bold' }}>{v}</div>
            <div style={{ textTransform: 'capitalize', fontSize: 12 }}>{k}</div>
          </div>
        ))}
      </div>

      <form onSubmit={onCreate} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New task title" style={{ flex: 1, padding: 8 }} />
        <button disabled={createTask.isPending}>Add Task</button>
      </form>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search tasks..." style={{ flex: 1, padding: 8 }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PROCESSING">Processing</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {isLoading ? <p>Loading...</p> : (
        <table width="100%" cellPadding={8} style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
              <th>Title</th><th>Status</th><th>Created</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks?.items.map((t) => (
              <tr key={t.id} style={{ borderBottom: '1px solid #eee' }}>
                <td>{t.title}</td>
                <td>{t.status}</td>
                <td>{new Date(t.createdAt).toLocaleString()}</td>
                <td>
                  {t.status === 'FAILED' && <button onClick={() => retryTask.mutate(t.id)}>Retry</button>}{' '}
                  <button onClick={() => deleteTask.mutate(t.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tasks && tasks.totalPages > 1 && (
        <div style={{ marginTop: 12 }}>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
          <span style={{ margin: '0 8px' }}>Page {page} of {tasks.totalPages}</span>
          <button disabled={page >= tasks.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}

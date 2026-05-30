import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import PageHero from '../../components/layout/PageHero';
import PageState from '../../components/ui/PageState';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import usersService, { User } from '../../services/usersService';
import { ShieldCheck, UserMinus, UserPlus } from 'lucide-react';

const AVAILABLE_PERMISSIONS = [
  'submit_reports',
  'review_content',
  'access_analytics',
  'manage_users',
  'admin_access',
];

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [userTypeFilter, setUserTypeFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal for editing permissions
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editedPermissions, setEditedPermissions] = useState<string[]>([]);
  const [updating, setUpdating] = useState(false);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setLoadError(false);
      
      const params: any = { page: page - 1, limit: 10 };
      if (userTypeFilter) params.userType = userTypeFilter;
      if (activeFilter) params.isActive = activeFilter;

      const response = await usersService.getUsers(params);
      const payload = response.data || response;
      setUsers(Array.isArray(payload) ? payload : payload.users || []);
      setTotalPages(response.pagination?.pages || 1);
    } catch (error) {
      console.error('Failed to load users:', error);
      setLoadError(true);
      toast.error('Unable to load user registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [userTypeFilter, activeFilter, page]);

  const handleRoleChange = async (userId: string, newUserType: string) => {
    try {
      await usersService.updateUser(userId, { userType: newUserType as any });
      toast.success('User role updated');
      loadUsers();
    } catch {
      toast.error('Failed to update user role');
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      if (user.isActive) {
        await usersService.deactivateUser(user._id);
        toast.success('User account deactivated');
      } else {
        await usersService.activateUser(user._id);
        toast.success('User account activated');
      }
      loadUsers();
    } catch {
      toast.error('Failed to update user status');
    }
  };

  const handleOpenPermissions = (user: User) => {
    setEditingUser(user);
    setEditedPermissions(user.permissions || []);
  };

  const handleTogglePermission = (permission: string) => {
    setEditedPermissions((current) =>
      current.includes(permission)
        ? current.filter((p) => p !== permission)
        : [...current, permission]
    );
  };

  const handleSavePermissions = async () => {
    if (!editingUser) return;
    setUpdating(true);
    try {
      await usersService.updateUser(editingUser._id, { permissions: editedPermissions });
      toast.success('Permissions updated successfully');
      setEditingUser(null);
      loadUsers();
    } catch {
      toast.error('Failed to save permissions');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="page-shell">
      <PageHero
        kicker="Security Administration"
        title="User Registry & Permissions"
        description="Govern team member roles, customize feature permissions, and control account status across the misinformation desk."
      />

      {/* Filters */}
      <SpotlightCard className="mb-8 p-6" spotlightColor="rgba(0, 132, 255, 0.12)">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="filter-role">Filter by role</label>
            <select
              id="filter-role"
              className="field-input"
              value={userTypeFilter}
              onChange={(e) => {
                setUserTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              <option value="citizen">Citizen</option>
              <option value="journalist">Journalist</option>
              <option value="reviewer">Reviewer</option>
              <option value="government">Government</option>
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="filter-status">Filter by status</label>
            <select
              id="filter-status"
              className="field-input"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={loadUsers}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh users'}
            </button>
          </div>
        </div>
      </SpotlightCard>

      {loading ? (
        <PageState variant="loading" message="Loading users" />
      ) : loadError ? (
        <PageState
          variant="error"
          message="User registry unavailable"
          description="We could not load user profiles."
          action={
            <button type="button" className="btn-primary" onClick={loadUsers}>
              Retry
            </button>
          }
        />
      ) : users.length === 0 ? (
        <SpotlightCard className="p-10 text-center" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-3xl text-foreground">No users found</h2>
          <p className="mt-3 text-muted-foreground">Adjust filters to broaden the lookup.</p>
        </SpotlightCard>
      ) : (
        <div className="grid gap-6">
          {users.map((item) => (
            <SpotlightCard
              key={item._id}
              className="p-6"
              spotlightColor="rgba(255, 255, 255, 0.12)"
            >
              <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-display text-2xl text-foreground font-bold">
                      {item.username}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                        item.isActive
                          ? 'border border-green-200 bg-green-50 text-green-700'
                          : 'border border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                    <p>Email: <span className="font-medium text-foreground">{item.email}</span></p>
                    <p>Last Active: <span className="font-medium text-foreground">{item.activity?.lastActive ? new Date(item.activity.lastActive).toLocaleString() : 'Never'}</span></p>
                  </div>

                  {/* Permissions Tag */}
                  <div className="mt-4">
                    <p className="field-label">Granted permissions</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(item.permissions || []).length > 0 ? (
                        item.permissions.map((p) => (
                          <span
                            key={p}
                            className="rounded bg-black/5 border border-border px-2 py-0.5 text-xs font-mono text-foreground"
                          >
                            {p}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground italic">No permissions assigned</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-3 md:items-end">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`role-select-${item._id}`} className="sr-only">Role</label>
                    <select
                      id={`role-select-${item._id}`}
                      className="field-input py-1.5 px-3 text-xs w-40"
                      value={item.userType}
                      onChange={(e) => handleRoleChange(item._id, e.target.value)}
                    >
                      <option value="citizen">Citizen</option>
                      <option value="journalist">Journalist</option>
                      <option value="reviewer">Reviewer</option>
                      <option value="government">Government</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenPermissions(item)}
                      className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
                    >
                      <ShieldCheck className="size-3.5" />
                      Permissions
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`btn-secondary py-2 px-3 text-xs flex items-center gap-1.5 ${
                        item.isActive
                          ? 'hover:border-red-300 hover:text-red-600'
                          : 'hover:border-green-300 hover:text-green-600'
                      }`}
                    >
                      {item.isActive ? (
                        <>
                          <UserMinus className="size-3.5" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <UserPlus className="size-3.5" />
                          Activate
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="mt-8 flex justify-center gap-2">
          <button
            type="button"
            className="btn-secondary px-4 py-2"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span className="inline-flex items-center px-4 py-2 text-sm text-muted-foreground font-mono">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary px-4 py-2"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      ) : null}

      {/* Permissions Editor Modal */}
      {editingUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <SpotlightCard className="w-full max-w-md p-8" spotlightColor="rgba(0, 132, 255, 0.12)">
            <div className="mb-6 flex items-center justify-between">
              <h2 id="modal-title" className="font-display text-2xl text-foreground font-bold">Edit Permissions</h2>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </button>
            </div>

            <p className="text-sm text-muted-foreground mb-4">
              Toggle specific permission flags for reviewer <span className="font-semibold text-foreground">{editingUser.username}</span>:
            </p>

            <div className="space-y-3 mb-6">
              {AVAILABLE_PERMISSIONS.map((perm) => {
                const checked = editedPermissions.includes(perm);
                return (
                  <label
                    key={perm}
                    className="flex items-center justify-between rounded-xl border border-border bg-white/70 p-3 hover:bg-black/5 transition cursor-pointer"
                  >
                    <span className="font-mono text-sm text-foreground">{perm}</span>
                    <input
                      type="checkbox"
                      className="size-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      checked={checked}
                      onChange={() => handleTogglePermission(perm)}
                    />
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              className="btn-primary w-full"
              disabled={updating}
              onClick={handleSavePermissions}
            >
              {updating ? 'Saving...' : 'Save Permissions'}
            </button>
          </SpotlightCard>
        </div>
      ) : null}
    </div>
  );
}

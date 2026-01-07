import React, { useState, useEffect } from 'react';
import { Search, Edit, Shield, Clock, CheckCircle, XCircle, Calendar, User } from 'lucide-react';
import { fetchUsers, updateUser, deleteUser, updateUserStatus } from '../../../api/admin';
import { assignAdminPrivileges, revokeAdminPrivileges, updateUserPermissions } from '../../../api/adminOperations';

const UserAccountManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [adminExpiryDate, setAdminExpiryDate] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async (forceRefresh = false) => {
    try {
      setLoading(true);
      
      // Add a small delay if force refresh to ensure backend has processed the change
      if (forceRefresh) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      const data = await fetchUsers({ _t: Date.now() }); // Add timestamp to prevent caching
      console.log('Fetched users data:', data); // Debug log
      setUsers(data.results || data || []);
    } catch (error) {
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (userId, isActive) => {
    try {
      await updateUserStatus(userId, isActive);
      loadUsers();
    } catch (error) {
      console.error('Error updating user status:', error);
      alert('Failed to update user status');
    }
  };

  const handleAssignAdmin = async () => {
    try {
      await assignAdminPrivileges(selectedUser.id, adminExpiryDate);
      setShowAdminModal(false);
      setAdminExpiryDate('');
      setSelectedUser(null);
      
      // Force reload users data
      await loadUsers(true);
      
      alert('Admin privileges assigned successfully');
    } catch (error) {
      console.error('Error assigning admin privileges:', error);
      alert('Failed to assign admin privileges');
    }
  };

  const handleRevokeAdmin = async () => {
    try {
      const result = await revokeAdminPrivileges(selectedUser.id);
      console.log('Revoke result:', result);
      
      setShowRevokeModal(false);
      setSelectedUser(null);
      
      // Force reload users data with refresh flag
      await loadUsers(true);
      
      if (result.new_role) {
        alert(`Admin privileges revoked successfully. User role changed to: ${result.new_role}`);
      } else {
        alert('Admin privileges revoked successfully');
      }
    } catch (error) {
      console.error('Error revoking admin privileges:', error);
      const errorMsg = error.message || 'Unknown error';
      if (errorMsg.includes('permanent admin')) {
        alert('Cannot revoke privileges from permanent administrator');
      } else {
        alert('Failed to revoke admin privileges: ' + errorMsg);
      }
    }
  };

  const filteredUsers = users.filter(user => {
    const userName = user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.username;
    return userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           user.role?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getRoleColor = (role) => {
    const colors = {
      'admin': 'bg-red-100 text-red-800',
      'production_manager': 'bg-green-100 text-green-800',
      'inventory_manager': 'bg-blue-100 text-blue-800',
      'quality_manager': 'bg-purple-100 text-purple-800',
      'viewer': 'bg-gray-100 text-gray-800'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-4xl font-bold text-gray-900">User Account Management</h2>
        <div className="flex items-center space-x-4">
          <div className="relative w-full max-w-md">
            <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search users by name, email, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 text-xl font-bold bg-white shadow-sm hover:shadow-md"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading users...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
          <p className="text-gray-500">No users match your search criteria.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-lg font-bold text-gray-700 uppercase">User</th>
                <th className="px-6 py-3 text-left text-lg font-bold text-gray-700 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-lg font-bold text-gray-700 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-lg font-bold text-gray-700 uppercase">Admin Expiry</th>
                <th className="px-6 py-3 text-left text-lg font-bold text-gray-700 uppercase">Last Active</th>
                <th className="px-6 py-3 text-left text-lg font-bold text-gray-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className={`hover:bg-gray-50 ${user.role === 'admin' && !user.admin_expiry ? 'font-bold bg-yellow-50' : ''}`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="ml-4">
                        <div className={`text-base font-medium ${user.role === 'admin' && !user.admin_expiry ? 'font-bold text-gray-900' : 'text-gray-900'}`}>
                          {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.username}
                        </div>
                        <div className={`text-sm ${user.role === 'admin' && !user.admin_expiry ? 'font-bold text-gray-700' : 'text-gray-500'}`}>{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-sm font-semibold rounded-full ${getRoleColor(user.role)}`}>
                      {user.role?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {user.role === 'admin' ? (
                      <span className="inline-flex px-3 py-1 text-base font-medium rounded-full bg-green-100 text-green-800">
                        Active (Admin)
                      </span>
                    ) : (
                      <select
                        value={user.is_active ? 'active' : 'inactive'}
                        onChange={(e) => handleStatusChange(user.id, e.target.value === 'active')}
                        className={`text-lg rounded-full px-4 py-2 font-bold ${
                          user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="text-base">
                      {user.admin_expiry ? (
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {new Date(user.admin_expiry).toLocaleDateString()}
                        </div>
                      ) : (
                        user.role === 'admin' ? 'Permanent' : 'N/A'
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className="text-base">{user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      {/* Hide Edit Permissions and Assign Admin buttons for permanent admin */}
                      {!(user.role === 'admin' && !user.admin_expiry) && (
                        <>
                          <button
                            onClick={() => {
                              setSelectedUser(user);
                              setShowPermissionsModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-900 p-2"
                            title="Edit Permissions"
                          >
                            <Edit className="w-8 h-8" />
                          </button>
                          {(user.admin_expiry || (user.role === 'admin' && user.original_role)) ? (
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowRevokeModal(true);
                              }}
                              className="text-red-600 hover:text-red-900 p-2"
                              title="Revoke Admin Privileges"
                            >
                              <XCircle className="w-8 h-8" />
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowAdminModal(true);
                              }}
                              className="text-purple-600 hover:text-purple-900 p-2"
                              title="Assign Admin"
                            >
                              <Shield className="w-8 h-8" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Permissions Modal */}
      {showPermissionsModal && selectedUser && (
        <PermissionsModal
          user={selectedUser}
          onClose={() => setShowPermissionsModal(false)}
          onSave={loadUsers}
        />
      )}

      {/* Admin Assignment Modal */}
      {showAdminModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold mb-4">Assign Admin Privileges</h3>
            <p className="text-gray-600 mb-4">
              Assign temporary admin privileges to {selectedUser.first_name && selectedUser.last_name ? `${selectedUser.first_name} ${selectedUser.last_name}` : selectedUser.username}
            </p>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Expiry Date
              </label>
              <input
                type="datetime-local"
                value={adminExpiryDate}
                onChange={(e) => setAdminExpiryDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowAdminModal(false);
                  setAdminExpiryDate('');
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAssignAdmin}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Admin Modal */}
      {showRevokeModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center mb-4">
              <XCircle className="w-6 h-6 text-red-600 mr-2" />
              <h3 className="text-lg font-bold text-red-600">Revoke Admin Privileges</h3>
            </div>
            <p className="text-gray-600 mb-4">
              Are you sure you want to revoke admin privileges from {selectedUser.first_name && selectedUser.last_name ? `${selectedUser.first_name} ${selectedUser.last_name}` : selectedUser.username}?
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-yellow-800">
                <strong>Warning:</strong> This action will immediately remove all admin privileges and revert the user to their original role.
              </p>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowRevokeModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeAdmin}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
              >
                Revoke Privileges
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PermissionsModal = ({ user, onClose, onSave }) => {
  const [permissions, setPermissions] = useState({
    view: false,
    edit: false,
    approve: false,
    monitor: false
  });

  useEffect(() => {
    // Load user permissions
    setPermissions(user.permissions || {
      view: false,
      edit: false,
      approve: false,
      monitor: false
    });
  }, [user]);

  const handleSave = async () => {
    try {
      await updateUserPermissions(user.id, permissions);
      onSave();
      onClose();
      alert('Permissions updated successfully');
    } catch (error) {
      console.error('Error updating permissions:', error);
      alert('Failed to update permissions');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-bold mb-4">Edit Permissions - {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.username}</h3>
        
        <div className="space-y-4">
          {Object.entries(permissions).map(([key, value]) => (
            <label key={key} className="flex items-center">
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => setPermissions({...permissions, [key]: e.target.checked})}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-900 capitalize">{key}</span>
            </label>
          ))}
        </div>
        
        <div className="flex space-x-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="mt-4 bg-gradient-to-r from-[#487574] to-[#5a8a87] text-white py-6 px-6 shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <h3 className="text-xl font-bold">Vinic AI</h3>
            <p className="text-base font-bold opacity-90">Wine Production Intelligence</p>
          </div>
          <div className="text-center md:text-right">
            <p className="text-base font-bold">© 2025 VinicAI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default UserAccountManagement;
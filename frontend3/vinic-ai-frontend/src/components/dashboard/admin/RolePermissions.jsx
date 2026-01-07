import React, { useState, useEffect } from 'react';
import { Shield, Users, Plus, Edit, Trash, Check, X } from 'lucide-react';
import { fetchRoles, createRole, updateRole, deleteRole } from '../../../api/admin';

const RolePermissions = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      setLoading(true);
      const data = await fetchRoles();
      setRoles(data.results || data);
    } catch (error) {
      console.error('Error loading roles:', error);
    } finally {
      setLoading(false);
    }
  };

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [newRole, setNewRole] = useState({
    name: '',
    description: '',
    permissions: {
      users: { create: false, read: false, update: false, delete: false },
      system: { create: false, read: false, update: false, delete: false },
      reports: { create: false, read: false, update: false, delete: false },
      security: { create: false, read: false, update: false, delete: false }
    }
  });

  const permissionCategories = [
    { key: 'users', label: 'User Management', description: 'Manage user accounts and profiles' },
    { key: 'system', label: 'System Settings', description: 'Configure system settings and preferences' },
    { key: 'reports', label: 'Reports & Analytics', description: 'Access and generate reports' },
    { key: 'security', label: 'Security Center', description: 'Manage security settings and logs' }
  ];

  const permissionActions = [
    { key: 'create', label: 'Create', color: 'text-green-600' },
    { key: 'read', label: 'Read', color: 'text-blue-600' },
    { key: 'update', label: 'Update', color: 'text-yellow-600' },
    { key: 'delete', label: 'Delete', color: 'text-red-600' }
  ];

  const handleAddRole = () => {
    setEditingRole(null);
    setNewRole({
      name: '',
      description: '',
      permissions: {
        users: { create: false, read: false, update: false, delete: false },
        system: { create: false, read: false, update: false, delete: false },
        reports: { create: false, read: false, update: false, delete: false },
        security: { create: false, read: false, update: false, delete: false }
      }
    });
    setShowRoleModal(true);
  };

  const handleEditRole = (role) => {
    setEditingRole(role);
    setNewRole(role);
    setShowRoleModal(true);
  };

  const handleSaveRole = async () => {
    try {
      setLoading(true);
      if (editingRole) {
        await updateRole(editingRole.id, newRole);
      } else {
        await createRole(newRole);
      }
      setShowRoleModal(false);
      loadRoles();
    } catch (error) {
      console.error('Error saving role:', error);
      alert('Failed to save role');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRole = async (roleId) => {
    if (window.confirm('Are you sure you want to delete this role?')) {
      try {
        await deleteRole(roleId);
        loadRoles();
      } catch (error) {
        console.error('Error deleting role:', error);
        alert('Failed to delete role');
      }
    }
  };

  const handlePermissionChange = (category, action, value) => {
    setNewRole(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [category]: {
          ...prev.permissions[category],
          [action]: value
        }
      }
    }));
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Roles & Permissions</h2>
        <button
          onClick={handleAddRole}
          className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Role</span>
        </button>
      </div>

      {/* Roles Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {roles.map((role) => (
          <div key={role.id} className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-gray-900">{role.name}</h3>
              </div>
              <div className="flex space-x-1">
                <button
                  onClick={() => handleEditRole(role)}
                  className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                >
                  <Edit className="w-4 h-4" />
                </button>
                {role.userCount === 0 && (
                  <button
                    onClick={() => handleDeleteRole(role.id)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">{role.description}</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1">
                <Users className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">{role.userCount} users</span>
              </div>
              <div className="text-sm text-blue-600">
                {Object.values(role.permissions).reduce((total, perms) => 
                  total + Object.values(perms).filter(Boolean).length, 0
                )} permissions
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Permissions Matrix */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Permissions Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                {permissionCategories.map((category) => (
                  <th key={category.key} className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    {category.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {roles.map((role) => (
                <tr key={role.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Shield className="w-5 h-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">{role.name}</div>
                        <div className="text-sm text-gray-500">{role.userCount} users</div>
                      </div>
                    </div>
                  </td>
                  {permissionCategories.map((category) => (
                    <td key={category.key} className="px-6 py-4 text-center">
                      <div className="flex justify-center space-x-1">
                        {permissionActions.map((action) => (
                          <div key={action.key} className="flex flex-col items-center">
                            {role.permissions[category.key][action.key] ? (
                              <Check className={`w-4 h-4 ${action.color}`} />
                            ) : (
                              <X className="w-4 h-4 text-gray-300" />
                            )}
                            <span className="text-xs text-gray-500 mt-1">{action.label.charAt(0)}</span>
                          </div>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">{editingRole ? 'Edit Role' : 'Add New Role'}</h3>
              <button
                onClick={() => setShowRoleModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Role Name</label>
                  <input
                    type="text"
                    value={newRole.name}
                    onChange={(e) => setNewRole({...newRole, name: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter role name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <input
                    type="text"
                    value={newRole.description}
                    onChange={(e) => setNewRole({...newRole, description: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter role description"
                  />
                </div>
              </div>

              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-4">Permissions</h4>
                <div className="space-y-6">
                  {permissionCategories.map((category) => (
                    <div key={category.key} className="border border-gray-200 rounded-lg p-4">
                      <div className="mb-3">
                        <h5 className="text-md font-medium text-gray-900">{category.label}</h5>
                        <p className="text-sm text-gray-500">{category.description}</p>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {permissionActions.map((action) => (
                          <label key={action.key} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={newRole.permissions[category.key][action.key]}
                              onChange={(e) => handlePermissionChange(category.key, action.key, e.target.checked)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className={`text-sm ${action.color}`}>{action.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowRoleModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-xl hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveRole}
                  className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-xl hover:bg-blue-700"
                >
                  {editingRole ? 'Update Role' : 'Create Role'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RolePermissions;
export const PERMISSIONS = {
  WILDCARD: '*',

  USERS_MANAGE_ROLES: 'users:manage_roles',
  USERS_VIEW_DIRECTORY: 'users:view_directory',
  USERS_MANAGE: 'users:manage',
  AUTH_ADMIN_OVERRIDE: 'auth:admin_override',

  ROLES_MANAGE: 'roles:manage',

  DEPARTMENTS_VIEW: 'departments:view',
  DEPARTMENTS_MANAGE: 'departments:manage',

  CATEGORIES_VIEW: 'categories:view',
  CATEGORIES_MANAGE: 'categories:manage',

  ASSETS_VIEW: 'assets:view',
  ASSETS_MANAGE: 'assets:manage',
  ASSETS_IMPORT: 'assets:import',

  ALLOCATIONS_VIEW: 'allocations:view',
  ALLOCATIONS_MANAGE: 'allocations:manage',
  ALLOCATIONS_REQUEST: 'allocations:request',

  TRANSFERS_VIEW: 'transfers:view',
  TRANSFERS_REQUEST: 'transfers:request',
  TRANSFERS_APPROVE: 'transfers:approve',

  RETURNS_VIEW: 'returns:view',
  RETURNS_REQUEST: 'returns:request',
  RETURNS_APPROVE: 'returns:approve',

  BOOKINGS_VIEW: 'bookings:view',
  BOOKINGS_MANAGE_RESOURCES: 'bookings:manage_resources',
  BOOKINGS_CREATE: 'bookings:create',

  MAINTENANCE_VIEW: 'maintenance:view',
  MAINTENANCE_REQUEST: 'maintenance:request',
  MAINTENANCE_MANAGE: 'maintenance:manage',

  AUDITS_VIEW: 'audits:view',
  AUDITS_MANAGE: 'audits:manage',
  AUDITS_VERIFY: 'audits:verify',

  REPORTS_VIEW: 'reports:view',

  NOTIFICATIONS_VIEW: 'notifications:view',

  ACTIVITY_LOGS_VIEW: 'activity_logs:view',

  APPROVALS_VIEW: 'approvals:view',
  APPROVALS_DECIDE: 'approvals:decide',
  APPROVALS_MANAGE: 'approvals:manage',

  SETTINGS_MANAGE: 'settings:manage',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

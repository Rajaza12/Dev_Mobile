import type { UserRole } from './types';

export type RoleTab = {
  route: 'index' | 'students' | 'classes' | 'attendance' | 'grades' | 'schedule' | 'finances' | 'children' | 'more' | 'schools';
  labelKey:
    | 'dashboard'
    | 'students'
    | 'classes'
    | 'attendance'
    | 'grades'
    | 'schedule'
    | 'finances'
    | 'children'
    | 'more'
    | 'schools';
  icon: string;
};

const home: RoleTab = { route: 'index', labelKey: 'dashboard', icon: '⌂' };
const more: RoleTab = { route: 'more', labelKey: 'more', icon: '•••' };
const students: RoleTab = { route: 'students', labelKey: 'students', icon: '◉' };
const classes: RoleTab = { route: 'classes', labelKey: 'classes', icon: '▤' };
const attendance: RoleTab = {
  route: 'attendance',
  labelKey: 'attendance',
  icon: '✓',
};
const grades: RoleTab = { route: 'grades', labelKey: 'grades', icon: '★' };
const schedule: RoleTab = { route: 'schedule', labelKey: 'schedule', icon: '▦' };
const finances: RoleTab = {
  route: 'finances',
  labelKey: 'finances',
  icon: 'MAD',
};
const children: RoleTab = {
  route: 'children',
  labelKey: 'children',
  icon: '♡',
};

export const roleTabs: Record<UserRole, RoleTab[]> = {
  SUPER_ADMIN: [home, students, classes, attendance, finances, more],
  DIRECTOR: [home, students, classes, attendance, finances, more],
  ADMINISTRATOR: [home, students, classes, attendance, more],
  ACCOUNTANT: [home, finances, students, more],
  TEACHER: [home, classes, attendance, grades, more],
  SUPERVISOR: [home, classes, attendance, more],
  STUDENT: [home, schedule, grades, more],
  PARENT: [home, children, attendance, finances, more],
};

export const roleLabelKeys: Record<UserRole, string> = {
  SUPER_ADMIN: 'role_SUPER_ADMIN',
  DIRECTOR: 'role_DIRECTOR',
  ADMINISTRATOR: 'role_ADMINISTRATOR',
  ACCOUNTANT: 'role_ACCOUNTANT',
  TEACHER: 'role_TEACHER',
  SUPERVISOR: 'role_SUPERVISOR',
  STUDENT: 'role_STUDENT',
  PARENT: 'role_PARENT',
};

export const featureRoleAccess: Record<string, UserRole[]> = {
  students: ['SUPER_ADMIN', 'DIRECTOR', 'ADMINISTRATOR', 'ACCOUNTANT'],
  classes: [
    'SUPER_ADMIN',
    'DIRECTOR',
    'ADMINISTRATOR',
    'TEACHER',
    'SUPERVISOR',
  ],
  attendance: [
    'SUPER_ADMIN',
    'DIRECTOR',
    'ADMINISTRATOR',
    'TEACHER',
    'SUPERVISOR',
    'STUDENT',
    'PARENT',
  ],
  grades: ['SUPER_ADMIN', 'DIRECTOR', 'ADMINISTRATOR', 'TEACHER', 'STUDENT', 'PARENT'],
  schedule: ['SUPER_ADMIN', 'DIRECTOR', 'ADMINISTRATOR', 'TEACHER', 'STUDENT'],
  finances: ['SUPER_ADMIN', 'DIRECTOR', 'ACCOUNTANT', 'PARENT'],
  children: ['PARENT'],
};

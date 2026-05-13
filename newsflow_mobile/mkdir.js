const fs = require('fs');
const dirs = [
  'lib/config',
  'lib/core/network',
  'lib/core/services',
  'lib/core/utils',
  'lib/features/auth/data/models',
  'lib/features/auth/data/repositories',
  'lib/features/auth/domain/entities',
  'lib/features/auth/domain/repositories',
  'lib/features/auth/presentation/providers',
  'lib/features/auth/presentation/screens',
  'lib/features/auth/presentation/widgets',
  'lib/features/dashboard/data/models',
  'lib/features/dashboard/data/repositories',
  'lib/features/dashboard/domain/entities',
  'lib/features/dashboard/domain/repositories',
  'lib/features/dashboard/presentation/providers',
  'lib/features/dashboard/presentation/screens',
  'lib/features/dashboard/presentation/widgets',
  'lib/shared/widgets'
];
dirs.forEach(d => fs.mkdirSync(d, { recursive: true }));
console.log('Directories created!');

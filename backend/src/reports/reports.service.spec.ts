import { ReportsService } from './reports.service';
import { PrismaService } from '../database/prisma.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

describe('ReportsService', () => {
  const adminUser: AuthenticatedContext = {
    userId: 1,
    publicId: 'user-1',
    username: 'superadmin',
    fullName: 'Aarav Rao',
    roles: ['SUPER_ADMIN'],
    permissions: ['dashboard:view', 'report:export'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  it('exports loan-portfolio CSV without altering headers or columns', async () => {
    const prisma = {
      loanAccount: {
        findMany: jest.fn().mockResolvedValue([
          {
            loanNumber: 'LN-2026-00001',
            shg: { groupCode: 'SHG-001', name: 'Sneha SHG' },
            member: { systemMemberCode: 'MEM-001' },
            lenderCategory: 'STREE_NIDHI',
            sanctionedPrincipal: '50000.00',
            outstandingPrincipal: '30000.00',
            outstandingInterest: '2000.00',
            status: 'ACTIVE',
          },
        ]),
      },
    } as unknown as PrismaService;
    const geoScope = {
      buildShgWhere: jest.fn().mockReturnValue({ deletedAt: null }),
    } as unknown as GeographyScopeService;

    const service = new ReportsService(prisma, geoScope);
    const result = await service.exportCsv(adminUser, 'loan-portfolio');

    expect(result.filename).toBe('sakhisetu-loan-portfolio-demo.csv');
    expect(result.csv).toContain(
      'LoanNumber,SHGCode,SHGName,MemberCode,LenderCategory,SanctionedPrincipal,OutstandingPrincipal,OutstandingInterest,Status',
    );
    expect(result.csv).toContain('"LN-2026-00001","SHG-001","Sneha SHG","MEM-001","STREE_NIDHI",50000.00,30000.00,2000.00,"ACTIVE"');
  });
});

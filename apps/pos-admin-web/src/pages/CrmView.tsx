import { Paper, Text, Table, Badge } from '@mantine/core';
import { useThemeStore } from '../store/useThemeStore';

interface ICrmMember {
  id: string;
  name: string;
  phone: string;
  tier: string;
  tierColor: string;
  points: number;
}

const INITIAL_MEMBERS: ICrmMember[] = [
  {
    id: 'cust-1',
    name: 'ဦးမောင်မောင်',
    phone: '09-912345678',
    tier: 'GOLD MEMBER',
    tierColor: 'orange',
    points: 1250,
  },
];

export function CrmView() {
  const { theme: activeTheme } = useThemeStore();

  return (
    <Paper
      p="xl"
      radius="md"
      className={`min-h-0 min-w-0 flex-1 overflow-auto ${activeTheme.panel} border ${activeTheme.border}`}
    >
      <div className="mb-6">
        <Text size="xl" fw={800} className={activeTheme.textPrimary}>
          CUSTOMER RELATIONSHIP MANAGEMENT (CRM & Loyalty)
        </Text>
        <Text size="xs" className={`mt-1 ${activeTheme.textSecondary}`}>
          ဖောက်သည်အသင်းဝင်များ၏ အချက်အလက်များနှင့်
          သစ္စာစောင့်သိမှုအမှတ်များကို စီမံခန့်ခွဲရန်
        </Text>
      </div>

      <Table
        verticalSpacing="md"
        horizontalSpacing="lg"
        className="min-w-[640px]"
      >
        <Table.Thead className={activeTheme.bg}>
          <Table.Tr>
            <Table.Th className={activeTheme.textSecondary}>
              ဖောက်သည်အမည်
            </Table.Th>
            <Table.Th className={activeTheme.textSecondary}>
              ဖုန်းနံပါတ်
            </Table.Th>
            <Table.Th className={activeTheme.textSecondary}>
              အသင်းဝင်အဆင့် (Tier)
            </Table.Th>
            <Table.Th className={activeTheme.textSecondary}>
              စုဆောင်းရရှိထားသော အမှတ် (Points)
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {INITIAL_MEMBERS.map((member) => (
            <Table.Tr
              key={member.id}
              className={`border-b ${activeTheme.border}`}
            >
              <Table.Td className={`font-bold ${activeTheme.textPrimary}`}>
                {member.name}
              </Table.Td>
              <Table.Td className={`font-mono ${activeTheme.textSecondary}`}>
                {member.phone}
              </Table.Td>
              <Table.Td>
                <Badge color={member.tierColor}>{member.tier}</Badge>
              </Table.Td>
              <Table.Td className="font-mono font-bold text-[#10b981]">
                {member.points.toLocaleString()} PTS
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Paper>
  );
}
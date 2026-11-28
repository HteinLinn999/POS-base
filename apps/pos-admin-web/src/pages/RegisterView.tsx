import { useState } from 'react';
import { TextInput, PasswordInput, Button, Paper, Title, Text, Container, Select, Anchor } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconLock, IconUser, IconUserPlus, IconMail } from '@tabler/icons-react';
import { api } from '../api/axios';

interface RegisterViewProps {
  onRegisterSuccess: (user?: any) => void;
  onSwitchToLogin: () => void;
}

export const RegisterView = ({ onRegisterSuccess, onSwitchToLogin }: RegisterViewProps) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<string | null>('CASHIER');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        username,
        email,
        password,
        role,
      });

      console.log('Register Response:', response.data);
      const resData = response.data; // { success, message, accessToken, user, data }

      const accessToken = resData?.accessToken;
      const userData = resData?.user ?? resData?.data;

      if (accessToken) {
        localStorage.setItem('token', accessToken);
      }

      if (userData) {
        localStorage.setItem('user', JSON.stringify(userData));
        notifications.show({
          title: 'အောင်မြင်ပါသည် 🟢',
          message: 'အကောင့်အသစ် ဖန်တီးပြီး စနစ်ထဲသို့ ဝင်ရောက်ပြီးပါပြီ။',
          color: 'teal',
        });
        onRegisterSuccess(userData);
      } else {
        notifications.show({
          title: 'အောင်မြင်ပါသည် 🟢',
          message: 'အကောင့်အသစ် ဖန်တီးပြီးပါပြီ။ ကျေးဇူးပြု၍ Login ဝင်ပါ။',
          color: 'teal',
        });
        onSwitchToLogin();
      }

    } catch (err: any) {
      notifications.show({
        title: 'အမှားအယွင်းရှိပါသည် ❌',
        message: err?.response?.data?.error?.message || 'အကောင့်ဖန်တီးရန် မအောင်မြင်ပါ',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#121318] p-4">
      <Container size={420} className="w-full">
        <div className="mb-6 text-center">
          <Title className="text-white text-3xl font-extrabold tracking-tight">CITY MART POS</Title>
          <Text c="dimmed" size="sm" mt={5}>ဝန်ထမ်းအသစ် မှတ်ပုံတင်ခြင်း</Text>
        </div>

        <Paper radius="md" p="xl" className="bg-[#1f2028] border border-[#2e303a] shadow-xl">
          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            <TextInput
              label="အကောင့်အမည် (Username)"
              placeholder="ဥပမာ - cashier_02"
              leftSection={<IconUser size={18} className="text-gray-400" />}
              value={username}
              onChange={(e) => setUsername(e.currentTarget.value)}
              required
              styles={{ input: { backgroundColor: '#16171d', color: '#fff', border: '1px solid #2e303a' }, label: { color: '#ccc' } }}
            />

            <TextInput
              label="အီးမေးလ် (Email)"
              placeholder="example@gmail.com"
              leftSection={<IconMail size={18} className="text-gray-400" />}
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
              styles={{ input: { backgroundColor: '#16171d', color: '#fff', border: '1px solid #2e303a' }, label: { color: '#ccc' } }}
            />

            <PasswordInput
              label="လျှို့ဝှက်နံပါတ် (Password)"
              placeholder="**********"
              leftSection={<IconLock size={18} className="text-gray-400" />}
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
              required
              styles={{ input: { backgroundColor: '#16171d', color: '#fff', border: '1px solid #2e303a' }, label: { color: '#ccc' } }}
            />

            {/*
            <Select
              label="ရာထူးအဆင့် (Role)"
              data={[
                { value: 'CASHIER', label: 'Cashier (ကောင်တာဝန်ထမ်း)' },
                { value: 'ADMIN', label: 'Admin (မန်နေဂျာ/အက်မင်)' },
              ]}
              value={role}
              onChange={setRole}
              styles={{ input: { backgroundColor: '#16171d', color: '#fff', border: '1px solid #2e303a' }, label: { color: '#ccc' } }}
            />
          */}
            <Button type="submit" fullWidth color="teal" mt="md" loading={loading} leftSection={<IconUserPlus size={18} />}>
              အကောင့်အသစ် ဖန်တီးမည် (Register)
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Text size="sm" c="dimmed">
              အကောင့်ရှိပြီးသားလား?{' '}
              <Anchor component="button" type="button" c="cyan" fw={700} onClick={onSwitchToLogin}>
                အကောင့်ဝင်မည် (Login)
              </Anchor>
            </Text>
          </div>
        </Paper>
      </Container>
    </div>
  );
};
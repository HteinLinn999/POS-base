import { useState } from 'react';
import { TextInput, PasswordInput, Button, Paper, Title, Text, Container, Anchor } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconLock, IconUser, IconLogin } from '@tabler/icons-react';
import { api } from '../api/axios';

interface LoginViewProps {
    onLoginSuccess: (user: any) => void;
    onSwitchToRegister: () => void;
}

export const LoginView = ({ onLoginSuccess, onSwitchToRegister }: LoginViewProps) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/auth/login', { username, password });

            // 💡 Axios Response structure အရ res.data ထဲတွင် server response ပါရှိသည်
            const responseData = res.data;

            if (responseData && responseData.accessToken) {
                localStorage.setItem('token', responseData.accessToken);
                localStorage.setItem('user', JSON.stringify(responseData.user));

                notifications.show({
                    title: 'အောင်မြင်ပါသည် 🟢',
                    message: 'အကောင့်ဝင်ရောက်ခြင်း အောင်မြင်ပါသည်။',
                    color: 'teal',
                });

                if (onLoginSuccess) {
                    onLoginSuccess(responseData.user);
                }
            } else {
                throw new Error('Token မတွေ့ရှိရပါ');
            }
        } catch (err: any) {
            console.error('Login Error Details:', err);
            const errorMessage =
                err?.response?.data?.message ||
                err?.message ||
                'အကောင့်ဝင်ရန် မအောင်မြင်ပါ';

            notifications.show({
                title: 'အမှားအယွင်းရှိပါသည် ❌',
                message: Array.isArray(errorMessage) ? errorMessage[0] : errorMessage,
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
                    <Text c="dimmed" size="sm" mt={5}>လုပ်ငန်းခွင်သုံး နေ့စဥ်အရောင်းနှင့် စာရင်းဇယား စနစ်</Text>
                </div>

                <Paper radius="md" p="xl" className="bg-[#1f2028] border border-[#2e303a] shadow-xl">
                    <form onSubmit={handleLogin} className="flex flex-col gap-4">
                        <TextInput
                            label="အကောင့်အမည် (Username)"
                            placeholder="ဥပမာ - cashier_01"
                            leftSection={<IconUser size={18} className="text-gray-400" />}
                            value={username}
                            onChange={(e) => setUsername(e.currentTarget.value)}
                            required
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

                        <Button type="submit" fullWidth color="cyan" mt="md" loading={loading} leftSection={<IconLogin size={18} />}>
                            စနစ်ထဲသို့ ဝင်မည် (Login)
                        </Button>
                        <Button
                            component="a"
                            href="http://localhost:3001/auth/google"
                            fullWidth
                            variant="default"
                            size="md"
                            mt="md"
                            className="bg-[#16171d] hover:bg-[#2e303a] text-white border border-[#2e303a] transition-all"
                            leftSection={
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                </svg>
                            }
                        >
                            Google ဖြင့် အကောင့်ဝင်မည် (Google Login)
                        </Button>
                        {/* <Button
                            component="a"
                            href="http://localhost:3001/auth/github"
                            fullWidth
                            variant="default"
                            size="md"
                            mt="sm"
                            className="bg-[#24292e] hover:bg-[#2f363d] text-white border border-[#2f363d] transition-all"
                            leftSection={
                                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                                </svg>
                            }
                        >
                            GitHub ဖြင့် အကောင့်ဝင်မည် (GitHub Login)
                        </Button> */}

                    </form>

                    <div className="mt-4 text-center">
                        <Text size="sm" c="dimmed">
                            အကောင့်မရှိသေးဘူးလား?{' '}
                            <Anchor component="button" type="button" c="cyan" fw={700} onClick={onSwitchToRegister}>
                                အကောင့်အသစ်ဖွင့်မည်
                            </Anchor>
                        </Text>
                    </div>
                </Paper>
            </Container>
        </div>
    );
};


import { Menu, ActionIcon, Text, Group, Divider, Badge } from '@mantine/core';
import { IconPalette, IconCheck, IconSun, IconMoon, IconDeviceDesktop } from '@tabler/icons-react';
import { useThemeStore } from '../store/useThemeStore';
import {
    //POS_THEMES,
    SYSTEM_THEME_ID,
    getThemesByMode,
    type ThemeConfig,
} from '../config/themes';

export const ThemeSwitcher = () => {
    const { themeId, setTheme } = useThemeStore();
    const { light, dark } = getThemesByMode();

    const renderThemeItem = (item: ThemeConfig) => (
        <Menu.Item
            key={item.id}
            onClick={() => setTheme(item.id)}
            leftSection={
                <div
                    className={`h-4 w-4 rounded-full border ${item.mode === 'dark' ? 'border-gray-600 bg-gray-800' : 'border-gray-300 bg-white'
                        }`}
                />
            }
            rightSection={item.id === themeId ? <IconCheck size={14} /> : null}
        >
            <Text size="sm">{item.name}</Text>
        </Menu.Item>
    );

    return (
        <Menu shadow="md" width={240} position="bottom-end">
            <Menu.Target>
                <ActionIcon variant="light" color="cyan" size="xl" radius="md" title="Theme">
                    <IconPalette size={24} />
                </ActionIcon>
            </Menu.Target>

            <Menu.Dropdown>
                {/* System / Auto */}
                <Menu.Item
                    onClick={() => setTheme(SYSTEM_THEME_ID)}
                    leftSection={<IconDeviceDesktop size={16} />}
                    rightSection={themeId === SYSTEM_THEME_ID ? <IconCheck size={14} /> : null}
                >
                    <Group gap="xs">
                        <Text size="sm">System (Auto)</Text>
                        <Badge size="xs" variant="light">
                            OS
                        </Badge>
                    </Group>
                </Menu.Item>

                <Divider my="xs" />

                {/* Light */}
                <Menu.Label>
                    <Group gap="xs">
                        <IconSun size={14} />
                        <Text size="xs" fw={700}>
                            LIGHT THEMES
                        </Text>
                    </Group>
                </Menu.Label>
                {light.map(renderThemeItem)}

                <Divider my="xs" />

                {/* Dark */}
                <Menu.Label>
                    <Group gap="xs">
                        <IconMoon size={14} />
                        <Text size="xs" fw={700}>
                            DARK THEMES
                        </Text>
                    </Group>
                </Menu.Label>
                {dark.map(renderThemeItem)}
            </Menu.Dropdown>
        </Menu>
    );
};
import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAppearance, type Appearance } from '@/hooks/use-appearance';

const opcoes: Array<{ valor: Appearance; rotulo: string; icone: typeof Sun }> =
    [
        { valor: 'light', rotulo: 'Claro', icone: Sun },
        { valor: 'dark', rotulo: 'Escuro', icone: Moon },
        { valor: 'system', rotulo: 'Sistema', icone: Monitor },
    ];

/** Alternância rápida de tema (claro / escuro / sistema). */
export function ThemeToggle() {
    const { appearance, updateAppearance } = useAppearance();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Alterar tema">
                    <Sun className="size-[18px] scale-100 rotate-0 transition-all duration-300 dark:scale-0 dark:-rotate-90" />
                    <Moon className="absolute size-[18px] scale-0 rotate-90 transition-all duration-300 dark:scale-100 dark:rotate-0" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuLabel>Tema</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={appearance}
                    onValueChange={(valor) =>
                        updateAppearance(valor as Appearance)
                    }
                >
                    {opcoes.map(({ valor, rotulo, icone: Icone }) => (
                        <DropdownMenuRadioItem key={valor} value={valor}>
                            <Icone aria-hidden />
                            {rotulo}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

import { usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import type { Auth } from '@/types';

/** Menu do usuário no cabeçalho (ao lado do seletor de tema). */
export function UserMenu() {
    const { auth } = usePage().props as { auth?: Auth };
    const getInitials = useInitials();
    const user = auth?.user;
    const perfil = auth?.roles?.[0];

    if (!user) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Menu da conta de ${user.name}`}
                    className="hover:bg-accent focus-visible:ring-ring/40 data-[state=open]:bg-accent flex items-center gap-2 rounded-xl p-1 pr-1.5 transition-colors outline-none focus-visible:ring-[3px] lg:pr-2"
                >
                    <Avatar className="size-8 rounded-lg">
                        <AvatarImage src={user.avatar} alt="" />
                        <AvatarFallback className="from-primary rounded-lg bg-gradient-to-br to-violet-500 text-xs font-semibold text-white">
                            {getInitials(user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <span className="hidden max-w-40 text-left leading-tight lg:block">
                        <span className="block truncate text-sm font-medium">
                            {user.name}
                        </span>
                        {perfil && (
                            <span className="text-muted-foreground block truncate text-[11px]">
                                {perfil}
                            </span>
                        )}
                    </span>
                    <ChevronDown
                        className="text-muted-foreground hidden size-4 lg:block"
                        aria-hidden
                    />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64" align="end" sideOffset={8}>
                <UserMenuContent user={user} />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

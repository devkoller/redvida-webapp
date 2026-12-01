/**
 * Capa de compatibilidad con `@sigma/ui`.
 *
 * Las pantallas del constructor se portaron de SIGMA Administrativo (Micrositios) casi sin
 * tocar: importan de aquí los mismos nombres que importaban de `@sigma/ui`, y aquí se apuntan a
 * los componentes de RedVida (`@/components/ui`, shadcn sobre Radix). La única pieza con otra
 * firma es `Combobox`, que se adapta abajo.
 */
import { Combobox as ComboboxRedVida } from "@/components/ui/combobox"
import { cn } from "@/lib/utils"

export { toast } from "sonner"
export { cn }

export { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
export {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog"
export { Badge } from "@/components/ui/badge"
export { Button, buttonVariants } from "@/components/ui/button"
export { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
export { Checkbox } from "@/components/ui/checkbox"
export {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"
export {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
export { Input } from "@/components/ui/input"
export { Label } from "@/components/ui/label"
export { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
export {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
export { Separator } from "@/components/ui/separator"
export { Skeleton } from "@/components/ui/skeleton"
export { Switch } from "@/components/ui/switch"
export {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
export { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
export { Textarea } from "@/components/ui/textarea"
export { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export interface ComboboxOption {
	value: string
	label: string
}

/**
 * `Combobox` con la firma de `@sigma/ui` (`options`, `searchPlaceholder`, `emptyText`) sobre el
 * de RedVida (`opciones`, `placeholderBusqueda`, `sinResultados`). Lleva `bg-card` de fábrica:
 * el trigger es transparente en modo claro (DESIGN.md §1.1).
 */
export function Combobox({
	id,
	options,
	value,
	onValueChange,
	placeholder,
	searchPlaceholder,
	emptyText,
	disabled,
	className,
}: {
	id?: string
	options: ComboboxOption[]
	value: string
	onValueChange: (valor: string) => void
	placeholder?: string
	searchPlaceholder?: string
	emptyText?: string
	disabled?: boolean
	className?: string
}) {
	return (
		<ComboboxRedVida
			id={id}
			opciones={options}
			value={value}
			onValueChange={onValueChange}
			placeholder={placeholder}
			placeholderBusqueda={searchPlaceholder}
			sinResultados={emptyText}
			disabled={disabled}
			className={cn("bg-card", className)}
		/>
	)
}

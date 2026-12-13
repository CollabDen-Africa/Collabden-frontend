import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { HiMagnifyingGlass, HiPlus, HiXMark } from 'react-icons/hi2';
import { useRouter } from "next/navigation";

interface ProjectHeaderProps {
  value?: string;
  onChange?: (value: string) => void;
}

export function ProjectHeader({ value = '', onChange }: ProjectHeaderProps) {
  const router = useRouter();
  
  return (
    <header className="flex flex-row items-center p-2 w-full gap-2">
      <div className="flex-1 min-w-0">
        <div className="relative w-full">
          <HiMagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted-theme z-100" />
          <Input 
            type="text" 
            placeholder="Search projects by name or description"
            aria-label="Search projects"
            className="w-full rounded-full pl-10 pr-4 py-2.5 text-[12px] text-text-muted"
          />
          {value && (
            <button
                type="button"
                onClick={() => onChange?.('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-100 w-5 h-5 flex items-center justify-center rounded-full text-text-muted-theme hover:text-white hover:bg-white/10 transition-colors"
            >
              <HiXMark className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      
      <Button
          variant="primary"
          icon={HiPlus}
          iconPosition="left"
          onClick={() => router.push("/projects/new-project")}
          className="flex items-center gap-1.75 bg-primary-green rounded-full px-2! sm:px-4.25 py-2.25 h-9.5"
      >
          <span className="font-sans font-semibold text-[12px] whitespace-nowrap mr-2 sm:mr-0">Create Project</span>
      </Button>
    </header>
  );
}
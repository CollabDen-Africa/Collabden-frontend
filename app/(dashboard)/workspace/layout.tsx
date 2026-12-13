"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Avatar from "@/components/ui/Avatar";
import WorkspaceSidebar from "@/components/features/workspace/WorkspaceSidebar";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HiOutlineChevronDown } from "react-icons/hi";
import { FiBell, FiSettings, FiClock, FiArrowLeft } from "react-icons/fi";
import ActivityPanel from "@/components/features/workspace/ActivityPanel";
import UpdatesPanel from "@/components/features/workspace/UpdatesPanel";
import SettingsPanel from "@/components/features/workspace/settings-panel/SettingsPanel";
import WorkspaceVerificationBanner from "@/components/features/workspace/WorkspaceVerificationBanner";
import ProjectDeadlineBanner from "@/components/features/workspace/ProjectDeadlineBanner";
import { useProjects } from "@/hooks/projects/useProjects";
import { handleApiError } from "@/lib/error-handler";
import { resolveUserName } from "@/lib/display-name";
import { useAuth } from "@/context/AuthContext";

import { WorkspaceProvider } from "@/context/WorkspaceContext";



const TABS = [

  { name: "Overview", path: "/workspace" },

  { name: "Files", path: "/workspace/files" },

  { name: "Messages", path: "/workspace/messages" },

  { name: "Tasks", path: "/workspace/tasks" },

  { name: "Agreements", path: "/workspace/agreements" },

   { name: "Royalties", path: "/workspace/royalties" },

  { name: "Payment", path: "/workspace/payment" },

];



export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {

  const pathname = usePathname();

  const router = useRouter();

  // Mobile back: go to the previous page, or the dashboard if this page was opened directly

  const handleBack = () => {

    if (typeof window !== "undefined" && window.history.length > 1) router.back();

    else router.push("/dashboard");

  };

  const [activeProject, setActiveProject] = useState("");

  //Panel States

  const [isActivityOpen, setIsActivityOpen] = useState(false);

  const [isUpdatesOpen, setIsUpdatesOpen] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [settingsTab, setSettingsTab] = useState<string | null>(null);

  // ?settings=<tab> deep link (e.g. notifications -> Settings > Applications)

  const settingsDeepLinkRef = useRef<string | null>(null);

  const { user } = useAuth();



  const { useAllProjects, useProjectDetail } = useProjects();

  const { data: apiProjects, error, isLoading } = useAllProjects();



  const sidebarProjects = useMemo(() => {

    if (!apiProjects?.length) return [];

    return apiProjects.map(p => p.name);

  }, [apiProjects]);



  const handleSelectProject = (name: string) => {

    setActiveProject(name);

    const proj = apiProjects?.find(p => p.name === name);

    if (proj) {

      localStorage.setItem("activeProjectId", proj.id);

    }

  };



  const initializedRef = useRef(false);



  useEffect(() => {

    if (typeof window !== "undefined" && apiProjects && apiProjects.length > 0 && !initializedRef.current) {

      initializedRef.current = true;

      const params = new URLSearchParams(window.location.search);

      const urlProjectId = params.get("projectId");

      if (urlProjectId) {

        const proj = apiProjects.find(p => p.id === urlProjectId);

        if (proj) {

          setActiveProject(proj.name);

          localStorage.setItem("activeProjectId", proj.id);

          return;

        }

      }

      

      const savedId = localStorage.getItem("activeProjectId");

      if (savedId) {

        const proj = apiProjects.find(p => p.id === savedId);

        if (proj) {

          setActiveProject(proj.name);

          return;

        }

      }



      setActiveProject(apiProjects[0].name);

      localStorage.setItem("activeProjectId", apiProjects[0].id);

    }

  }, [apiProjects]);



  const selectedProject = useMemo(() => {

    return apiProjects?.find(p => p.name === activeProject) || apiProjects?.[0] || null;

  }, [apiProjects, activeProject]);



  // Query for the full details (includes collaborators, etc.)

  const { data: projectDetails } = useProjectDetail(selectedProject?.id || "");



  // Check if the logged-in user is the project owner

  const isOwner = Boolean(

   user?.id && (projectDetails?.owner?.id === user.id || projectDetails?.ownerId === user.id)

    );

  // Open Settings on the requested tab once we know the user owns the project

  useEffect(() => {

    if (typeof window === "undefined") return;

    if (settingsDeepLinkRef.current === null) {

      const tab = new URLSearchParams(window.location.search).get("settings");

      settingsDeepLinkRef.current = tab === "applications" ? "app" : tab ? tab : "";

    }

    const wanted = settingsDeepLinkRef.current;

    if (!wanted || !projectDetails || !user?.id) return;

    // Wait until the project from ?projectId= is the one loaded

    const urlPid = new URLSearchParams(window.location.search).get("projectId");

    if (urlPid && projectDetails.id !== urlPid) return;

    settingsDeepLinkRef.current = "";

    if (isOwner) {

      setSettingsTab(wanted);

      setIsSettingsOpen(true);

    }

    // Clean the URL so a refresh doesn't re-open it

    const url = new URL(window.location.href);

    url.searchParams.delete("settings");

    window.history.replaceState(null, "", url.pathname + url.search + url.hash);

  }, [projectDetails, user?.id, isOwner]);



  // Dynamic collaborators list for header stack

  const headerCollaborators = useMemo(() => {

    const proj = projectDetails || selectedProject;

    if (!proj) return [];



    const map = new Map<string, { id: string; name: string; avatarUrl?: string }>();

    if (proj.owner) {

      const name = resolveUserName(proj.owner, "Owner");

      map.set(proj.owner.id, { id: proj.owner.id, name, avatarUrl: proj.owner.avatarUrl || undefined });

    }

    (proj.collaborators || []).forEach((c) => {

      if (c.user) {

        const name = resolveUserName(c.user, "Collaborator");

        map.set(c.user.id, { id: c.user.id, name, avatarUrl: c.user.avatarUrl || undefined });

      }

    });



    return Array.from(map.values());

  }, [projectDetails, selectedProject]);



  // Dynamic project progress percentage based on tasks

  const projectProgress = useMemo(() => {

    if (!projectDetails?.tasks || projectDetails.tasks.length === 0) return 0;

    const completed = projectDetails.tasks.filter((t: any) => t.status === "COMPLETED" || t.status === "DONE").length;

    return Math.round((completed / projectDetails.tasks.length) * 100);

  }, [projectDetails?.tasks]);



  if (error) {

    handleApiError(error);

  }



  return (

    <WorkspaceProvider

      projects={apiProjects || []}

      projectDetails={projectDetails || selectedProject || null}

      activeProjectName={activeProject}

      onSelectProject={handleSelectProject}

      isLoading={isLoading}

    >

      <div className="relative z-10 w-full max-w-378 mx-auto flex flex-col md:flex-row gap-6 p-4 sm:p-6 lg:p-8 text-white font-sans">

      {/* Desktop Sidebar (Hidden on Mobile) */}

      <WorkspaceSidebar

        projects={sidebarProjects}

        activeProject={activeProject}

        activeProjectObj={projectDetails || selectedProject}

        onSelectProject={handleSelectProject}

      />



      {/* Workspace Flow */}

      <main className="flex-1 flex flex-col w-full max-w-full min-w-0 md:max-w-291">



        {/* Mobile Back Button */}

        <div className="md:hidden flex items-center mb-3 w-full">

          <button

            type="button"

            onClick={handleBack}

            aria-label="Go back"

            className="flex items-center gap-2 pl-2 pr-4 py-2 rounded-full bg-white/10 border border-white/10 text-white font-sans font-medium text-[14px] hover:bg-white/15 transition-colors"

          >

            <FiArrowLeft size={18} />

            Back

          </button>

        </div>

        {/* Mobile Project Selector */}

        <div className="md:hidden flex flex-col gap-2 mb-4 w-full relative z-20">

          <span className="text-white/60 text-[12px] font-medium uppercase tracking-wider">Current Project</span>

          <div className="relative w-full">

            <select

              value={activeProject}

              onChange={(e) => handleSelectProject(e.target.value)}

              className="w-full appearance-none bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-white font-sans font-semibold text-[16px] outline-none focus:border-primary-green"

            >

              {sidebarProjects.map((project) => (

                <option key={project} value={project} className="bg-popover text-white">

                  {project}

                </option>

              ))}

            </select>

            <HiOutlineChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" size={20} />

          </div>

        </div>



        {/* Persistent Header */}

        <header className="flex flex-col xl:flex-row xl:items-center justify-between w-full mb-8 xl:mb-12 mt-2 md:mt-4 gap-6 relative z-10">

          <h1 className="font-sans font-medium text-[32px] md:text-[48px] leading-tight text-white tracking-wide">

            WORKSPACE

          </h1>



          {/* Right Side Info */}

          <div className="flex flex-row items-center justify-between xl:justify-end w-full xl:w-auto gap-4 sm:gap-6">



            {/* Dynamic Avatars */}

            <div className="flex items-center -space-x-3 sm:-space-x-4">

              {headerCollaborators.slice(0, 5).map((member, i) => (

                <div key={member.id} className="relative" style={{ zIndex: 10 - i }}>

                  <Avatar name={member.name} src={member.avatarUrl} className="w-9 h-9 sm:w-11 sm:h-11 text-[12px] border-2 border-primary-green" />

                </div>

              ))}

            </div>



            {/* Dynamic Progress Bar */}

            <div className="flex flex-col items-end gap-1.5 sm:gap-2">

              <span className="font-sans font-bold text-[12px] sm:text-[14px] text-white/80">

                {projectProgress}% ready

              </span>

              <div className="w-30 sm:w-39.75 h-1.75 bg-[#D9D9D9] rounded-full overflow-hidden">

                <div

                  className="h-full bg-primary-green rounded-full transition-all duration-500 ease-out"

                  style={{ width: `${projectProgress}%` }}

                />

              </div>

            </div>



          </div>

        </header>


        {/* Verification prompt — only shows on funded projects when caller needs KYC */}
        <WorkspaceVerificationBanner />

       {/* Deadline banner */}
        <ProjectDeadlineBanner project={projectDetails || selectedProject} isOwner={isOwner} />

        {/* Navigation Tabs */}

        <div className="w-full overflow-x-auto overflow-y-hidden custom-scrollbar border-b border-white/10 mb-6 sm:mb-8">

          <nav className="flex flex-nowrap items-center gap-6 sm:gap-12 pb-2 w-max px-1">

            {TABS.map((tab) => {

              const isActive = pathname === tab.path;

              return (

                <Link

                  key={tab.name}

                  href={tab.path}

                  className={`font-sans font-medium text-[16px] sm:text-[18px] transition-all whitespace-nowrap border-b-[2.5px] pb-2 -mb-[10.5px] ${isActive

                      ? "text-white border-primary-green"

                      : "text-white/60 hover:text-white border-transparent"

                    }`}

                >

                  {tab.name}

                </Link>

              );

            })}

          </nav>

        </div>



        {/* Page Content */}

        <div className="flex items-start gap-6 w-full h-full pb-10">

          

          <div className="flex-1 min-w-0 w-full h-full">

            {children}

          </div>



          <ActivityPanel 

            isOpen={isActivityOpen} 

            onClose={() => setIsActivityOpen(false)} 

          />

          <UpdatesPanel

            isOpen={isUpdatesOpen}

            onClose={() => setIsUpdatesOpen(false)}

          />

          <SettingsPanel

            isOpen={isSettingsOpen}

            onClose={() => { setIsSettingsOpen(false); setSettingsTab(null); }}

            project={projectDetails || selectedProject || undefined}

            initialTab={settingsTab}

          />

        </div>

      </main>



       {/* Right Toolbar */}

      <aside className="fixed bottom-0 left-0 w-full h-20 bg-card-glass-dark backdrop-blur-md border-t border-white/10 flex flex-row items-center justify-around pb-safe z-80 xl:relative xl:bottom-auto xl:left-auto xl:w-15 xl:h-auto xl:bg-transparent xl:border-none xl:flex-col xl:justify-start xl:gap-8 xl:pt-55 xl:shrink-0 xl:z-auto">



        {/* Updates Button */}

        <button 

          onClick={() => {

            setIsUpdatesOpen(!isUpdatesOpen);

            setIsActivityOpen(false);

            setIsSettingsOpen(false);

          }}

          className={`flex flex-col items-center gap-1.5 xl:gap-2 transition-opacity p-2 ${isUpdatesOpen ? "opacity-100" : "opacity-40 hover:opacity-100"}`}

        >

          <div className={`p-1.5 rounded-full transition-colors ${isUpdatesOpen ? "bg-white/20" : ""}`}>

            <FiBell size={20} className="text-white" />

          </div>

          <span className="font-sans font-semibold text-[10px] xl:text-[12px] text-white">Updates</span>

        </button>



        {/* Activity Button */}          

        <button 

          onClick={() => {

            setIsActivityOpen(!isActivityOpen);

            setIsUpdatesOpen(false); 

            setIsSettingsOpen(false);

          }}

          className={`flex flex-col items-center gap-1.5 xl:gap-2 transition-opacity p-2 ${isActivityOpen ? "opacity-100" : "opacity-40 hover:opacity-100"}`}

        >

          <div className={`p-1.5 rounded-full transition-colors ${isActivityOpen ? "bg-white/20" : ""}`}>

            <FiClock size={20} className="text-white" />

          </div>

          <span className="font-sans font-semibold text-[10px] xl:text-[12px] text-white">Activity</span>

        </button>



          {/* Settings Button */}

          {isOwner && (

        <button 

          onClick={() => {

            setIsSettingsOpen(!isSettingsOpen);

            setIsActivityOpen(false);

            setIsUpdatesOpen(false);

          }}

          className={`flex flex-col items-center gap-1.5 xl:gap-2 transition-opacity p-2 ${isSettingsOpen ? "opacity-100" : "opacity-40 hover:opacity-100"}`}

        >

          <div className={`p-1.5 rounded-full transition-colors ${isSettingsOpen ? "bg-white/20" : ""}`}>

            <FiSettings size={20} className="text-white" />

          </div>

          <span className="font-sans font-semibold text-[10px] xl:text-[12px] text-white">Settings</span>

            </button>

          )}



      </aside>

    </div>

    </WorkspaceProvider>

  );

} 


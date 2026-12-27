import {useEffect, useState, useRef} from "react";
import {useOutletContext, useParams, useNavigate, useLocation} from "react-router";
import {createProject, getProjectById} from "../../lib/puter.action";
import {generate3DView} from "../../lib/ai.action";
import {Box, X, Share2, Download, RefreshCcw} from "lucide-react";
import Button from "../../components/ui/Button";
import { ReactCompareSlider, ReactCompareSliderImage } from "react-compare-slider";

type VisualizerNavigationState = {
    projectId?: string;
    initialImage?: string;
    initialRendered?: string | null;
    name?: string | null;
    timestamp?: number;
};

const VisualizerId = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();
    const hasInitialGenerated = useRef(false);
    const activeProjectIdRef = useRef<string | null>(null);
    const visitRef = useRef(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentImage, setCurrentImage] = useState<string | null>( null);
    const { userId } = useOutletContext<AuthContext>()
    const [project, setProject] = useState<DesignItem | null>(null);
    const [isProjectLoading, setIsProjectLoading] = useState(true);
    const [projectLoadError, setProjectLoadError] = useState<string | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [unsavedItem, setUnsavedItem] = useState<DesignItem | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const navigationState = location.state as VisualizerNavigationState | null;




    const handleBack = () => navigate('/');

    const handleExport = () => {
        if (!currentImage) return;

        const link = document.createElement("a");
        link.href = currentImage;
        link.download = "nestify-render.png";
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    const runGeneration = async (item: DesignItem) => {
        if(!id || !item.sourceImage) return;
        const visit = visitRef.current;
        try {
            setIsProcessing(true);
            const result = await generate3DView({ sourceImage: item.sourceImage });

            if(result.renderedImage) {
                if (activeProjectIdRef.current !== item.id) {
                    await createProject({
                        item: { ...item, renderedImage: result.renderedImage, renderedPath: result.renderedPath },
                        visibility: item.isPublic ? "public" : "private",
                        requireHostedRender: true,
                    });
                    return;
                }
                setCurrentImage(result.renderedImage);

                const updatedItem = {
                    ...item,
                    renderedImage: result.renderedImage,
                    renderedPath: result.renderedPath,
                    timestamp: Date.now(),
                    ownerId: item.ownerId ?? userId ?? null,
                    isPublic: item.isPublic ?? false,
                }
                const saved = await createProject({ item: updatedItem, visibility: updatedItem.isPublic ? "public" : "private", requireHostedRender: true })
                if (activeProjectIdRef.current !== item.id) return;

                if(saved) {
                    setProject(saved);
                    setCurrentImage(saved.renderedImage || result.renderedImage);
                } else {
                setUnsavedItem(updatedItem);
                setSaveError('The render was not saved. Retry the save.');
            }
            }
        }catch (error) {
            console.error('Generation failed: ', error);
        }finally {
            if (visitRef.current === visit) setIsProcessing(false);
        }
    }
    const retrySave = async () => {
        if (!unsavedItem) return;
        setSaveError(null);

        const saved = await createProject({ item: unsavedItem, visibility: unsavedItem.isPublic ? "public" : "private", requireHostedRender: true });
        if (activeProjectIdRef.current !== unsavedItem.id) return;

        if (saved) {
            setProject(saved);
            setUnsavedItem(null);
        } else {
            setSaveError('Still not saved. Please try again.');
        }
    };
    useEffect(() => {
        setUnsavedItem(null);
        setSaveError(null);
        setProjectLoadError(null);
        activeProjectIdRef.current = id ?? null;
        visitRef.current += 1;
        setIsProcessing(false);
        let isMounted = true;

        const loadProject = async () => {
            if (!id) {
                setIsProjectLoading(false);
                return;
            }

            setIsProjectLoading(true);
            setProject(null);
            setCurrentImage(null);

            const fallbackProject: DesignItem | null =
                navigationState?.projectId === id && typeof navigationState.initialImage === "string"
                    ? {
                        id,
                        name: navigationState.name,
                        sourceImage: navigationState.initialImage,
                        renderedImage: navigationState.initialRendered,
                        timestamp: navigationState.timestamp ?? Date.now(),
                    }
                    : null;

            let fetchedProject: DesignItem | null = null;
            try {
                fetchedProject = await getProjectById({ id });
            } catch (error) {
                console.error("Failed to load project:", error);
            }

            if (!isMounted) return;

            const loadedProject = fetchedProject || fallbackProject;
            setProject(loadedProject);
            setCurrentImage(loadedProject?.renderedImage || null);
            setProjectLoadError(loadedProject ? null : "Unable to load this project. Please try again.");
            setIsProjectLoading(false);
            hasInitialGenerated.current = false;
        };

        loadProject();

        return () => {
            isMounted = false;
        };
    }, [id, loadAttempt, location.state]);

    useEffect(() => {
        if (
            isProjectLoading ||
            hasInitialGenerated.current ||
            !project?.sourceImage
        )
            return;

        if (project.renderedImage) {
            setCurrentImage(project.renderedImage);
            hasInitialGenerated.current = true;
            return;
        }

        hasInitialGenerated.current = true;
        void runGeneration(project);
    }, [project, isProjectLoading]);

    return (
        <div className="visualizer">
            <nav className="topbar">
                <div className="brand">
                    <Box className="logo" />

                    <span className="name">Nestify</span>
                </div>
                <Button variant="ghost" size="sm" onClick={handleBack}
                        className="exit">
                    <X className="icon" /> Exit Editor
                </Button>
            </nav>

            <section className="content">
                <div className="panel">
                    <div className="panel-header">
                        <div className="panel-meta">
                            <p>Project</p>
                            <h2>{project?.name || `Residence${id}`}</h2>
                            <p className="note">Created By You</p>
                        </div>
                        <div className="panel-actions">
                            <Button
                                size="sm"
                                onClick={handleExport}
                                className="export"
                                disabled={!currentImage}
                            >
                                <Download className="w-4 h-4 mr-2" /> Export
                            </Button>
                            <Button size="sm" onClick={() => {}} className="share">
                                <Share2 className="w-4 h-4 mr-2" />
                                Share
                            </Button>
                        </div>
                    </div>
                    {saveError && (
                        <div>
                            <p>{saveError}</p>
                            <Button size="sm" onClick={retrySave}>Retry save</Button>
                        </div>
                    )}
                    <div className={`render-area ${isProcessing ? 'is-processing': ''}`}>
                        {currentImage ? (
                            <img src={currentImage} alt="AI Render"
                                 className="render-img" />
                        ) : projectLoadError ? (
                            <div className="render-placeholder">
                                <div>
                                    <p role="alert">{projectLoadError}</p>
                                    <Button size="sm" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
                                        Retry
                                    </Button>
                                </div>
                            </div>
                        ) : isProjectLoading ? (
                            <div className="render-placeholder">
                                <p>Loading project...</p>
                            </div>
                        ) : (
                            <div className="render-placeholder">
                                {project?.sourceImage && (
                                    <img src={project?.sourceImage} alt="Original"
                                         className="render-fallback" />
                                )}
                            </div>
                        )}

                        {isProcessing && (
                            <div className="render-overlay">
                                <div className="rendering-card">
                                    <RefreshCcw className="spinner" />
                                    <span className="title">Rendering...</span>
                                    <span className="subtitle">Generating your 3D visualization</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <div className="panel compare">
                    <div className="panel-header">
                        <div className="panel-meta">
                            <p>Comparison</p>
                            <h3>Before and After</h3>
                        </div>
                        <div className="hint">Drag to compare</div>
                    </div>
                </div>

                <div className="compare-stage">
                    {project?.sourceImage && currentImage ? (
                        <ReactCompareSlider
                            defaultValue={50}
                            style={{ width: '100%', height: 'auto' }}
                            itemOne={
                                <ReactCompareSliderImage src={project.sourceImage} alt="before"
                                                         className="compare-img" />
                            }
                            itemTwo={
                                <ReactCompareSliderImage src={currentImage} alt="after"
                                                         className="compare-img" />
                            }
                        />
                    ) : (
                        <div className="compare-fallback">
                            {project?.sourceImage && (
                                <img src={project.sourceImage} alt="Before" className="compare-img" />
                            )}
                        </div>
                    )}
                </div>


            </section>
        </div>
    )
}
export default VisualizerId
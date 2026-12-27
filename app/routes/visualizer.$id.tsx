import {useEffect, useState, useRef} from "react";
import {useOutletContext, useParams, useNavigate} from "react-router";
import {createProject, getProjectById} from "../../lib/puter.action";
import {generate3DView} from "../../lib/ai.action";
import {Box, X, Share2, Download, RefreshCcw} from "lucide-react";
import Button from "../../components/ui/Button";
import { ReactCompareSlider, ReactCompareSliderImage } from "react-compare-slider";

const VisualizerId = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const hasInitialGenerated = useRef(false);
    const activeProjectIdRef = useRef<string | null>(null);
    const visitRef = useRef(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentImage, setCurrentImage] = useState<string | null>( null);
    const { userId } = useOutletContext<AuthContext>()
    const [project, setProject] = useState<DesignItem | null>(null);
    const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null);
    const [isProjectLoading, setIsProjectLoading] = useState(true);
    const [projectLoadError, setProjectLoadError] = useState<string | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [unsavedItem, setUnsavedItem] = useState<DesignItem | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const handleBack = () => navigate('/');

    const handleExport = async () => {
        if (!currentImage) return;

        const fallbackWindow = window.open("about:blank", "_blank");
        if (fallbackWindow) fallbackWindow.opener = null;

        try {
            const response = await fetch(currentImage);
            if (!response.ok) throw new Error("Failed to fetch render");

            const objectUrl = URL.createObjectURL(await response.blob());
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = "nestify-render.png";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
            fallbackWindow?.close();
        } catch (error) {
            if (fallbackWindow) {
                fallbackWindow.location.replace(currentImage);
            } else {
                console.error("Failed to export render:", error);
            }
        }
    };

    const runGeneration = async (item: DesignItem) => {
        if (!id || item.id !== id || !item.sourceImage || !userId || loadedForUserId !== userId) return;
        const visit = visitRef.current;
        try {
            setIsProcessing(true);
            const result = await generate3DView({ sourceImage: item.sourceImage });

            if(result.renderedImage) {
                if (visitRef.current !== visit || activeProjectIdRef.current !== item.id) return;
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
                if (visitRef.current !== visit || activeProjectIdRef.current !== item.id) return;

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
        if (!unsavedItem || !userId || loadedForUserId !== userId) return;
        const visit = visitRef.current;
        setSaveError(null);

        const saved = await createProject({ item: unsavedItem, visibility: unsavedItem.isPublic ? "public" : "private", requireHostedRender: true });
        if (visitRef.current !== visit || activeProjectIdRef.current !== unsavedItem.id) return;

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
        setLoadedForUserId(null);
        activeProjectIdRef.current = id ?? null;
        visitRef.current += 1;
        setIsProcessing(false);
        let isMounted = true;

        const loadProject = async () => {
            if (!id) {
                setIsProjectLoading(false);
                setProjectLoadError("Unable to load this project. Please try again.");
                return;
            }

            setIsProjectLoading(true);
            setProject(null);
            setCurrentImage(null);

            let fetchedProject: DesignItem | null = null;
            try {
                fetchedProject = await getProjectById({ id });
            } catch (error) {
                console.error("Failed to load project:", error);
            }

            if (!isMounted) return;

            const loadedProject = userId && fetchedProject?.id === id ? fetchedProject : null;
            setProject(loadedProject);
            setCurrentImage(loadedProject?.renderedImage || null);
            setLoadedForUserId(loadedProject ? userId : null);
            setProjectLoadError(loadedProject ? null : "Unable to load this project. Please try again.");
            setIsProjectLoading(false);
            hasInitialGenerated.current = false;
        };

        loadProject();

        return () => {
            isMounted = false;
        };
    }, [id, loadAttempt, userId]);

    useEffect(() => {
        if (
            isProjectLoading ||
            hasInitialGenerated.current ||
            !project?.sourceImage ||
            !userId ||
            loadedForUserId !== userId
        )
            return;

        if (project.renderedImage) {
            setCurrentImage(project.renderedImage);
            hasInitialGenerated.current = true;
            return;
        }

        hasInitialGenerated.current = true;
        void runGeneration(project);
    }, [project, isProjectLoading, loadedForUserId, userId]);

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
                </div>


            </section>
        </div>
    )
}
export default VisualizerId
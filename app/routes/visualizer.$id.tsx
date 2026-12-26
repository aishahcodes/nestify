import {useEffect, useState, useRef} from "react";
import {useLocation, useParams, useNavigate} from "react-router";
import {getProject} from "../../lib/puter.action";
import {generate3DView} from "../../lib/ai.action";
import {Box, X, Share2, Download, RefreshCcw} from "lucide-react";
import Button from "../../components/ui/Button";

const VisualizerId = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();
    const locationState = location.state as VisualizerLocationState | null;
    const hasInitialGenerated = useRef(false);
    const initialRender = locationState?.initialRender;
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentImage, setCurrentImage] = useState<string | null>(initialRender || null);

    const handleBack = () => navigate('/');

    const runGeneration = async () => {
        if(!initialImage) return;

        try {
            setIsProcessing(true);
            const result= await generate3DView({sourceImage: initialImage});

            if(result.renderedImage) {
                setCurrentImage(result.renderedImage);

                //update the project with the rendered image.
            }
        }catch (error) {
            console.error('Generation failed: ', error);
        }finally {
            setIsProcessing(false);
        }
    }


    const hasLocationState = location.state !== null && location.state !== undefined;
    const [savedProject, setSavedProject] = useState<DesignItem | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (hasLocationState || !id) {
            setSavedProject(null);
            setIsLoading(false);
            return;
        }

        let isCurrent = true;
        setSavedProject(null);
        setIsLoading(true);
        void getProject(id).then((project) => {
            if (isCurrent) setSavedProject(project);
        }).finally(() => {
            if (isCurrent) setIsLoading(false);
        });

        return () => {
            isCurrent = false;
        };
    }, [hasLocationState, id]);

    const initialImage = locationState?.initialImage ?? savedProject?.sourceImage ?? null;
    const name = locationState?.name ?? savedProject?.name ?? 'Untitled Project';

    useEffect(() => {
        if (isLoading || !initialImage || hasInitialGenerated.current) return;

        const existingRender = initialRender ?? savedProject?.renderedImage;
        hasInitialGenerated.current = true;

        if (existingRender) {
            setCurrentImage(existingRender);
            return;
        }

        void runGeneration();
    }, [isLoading, initialImage, initialRender, savedProject]);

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
                            <h2>{'Untitled Project'}</h2>
                            <p className="note">Created By You</p>
                        </div>
                        <div className="panel-actions">
                            <Button
                                size="sm"
                                onClick={() => {}}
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

                    <div className={`render-area ${isProcessing ? 'is-processing': ''}`}>
                        {currentImage ? (
                            <img src={currentImage} alt="AI Render"
                                 className="render-img" />
                        ) : (
                            <div className="render-placeholder">
                                {initialImage && (
                                    <img src={initialImage} alt="Original"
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
            </section>
        </div>
    )
}
export default VisualizerId
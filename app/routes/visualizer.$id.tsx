import {useEffect, useState} from "react";
import {useLocation, useParams} from "react-router";
import {getProject} from "../../lib/puter.action";

const VisualizerId = () => {
    const location = useLocation();
    const { id } = useParams();
    const locationState = location.state as VisualizerLocationState | null;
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

    return (
        <section>
            <h1> {name}</h1>

            <div className="visualizer">
                {initialImage && (
                    <div className="image-container">
                        <h2>Source Image</h2>
                        <img src={initialImage} alt="source" />
                    </div>
                )}
                {!initialImage && (
                    <p>{isLoading ? 'Loading project...' : 'Project not found.'}</p>
                )}
            </div>
        </section>
    )
}
export default VisualizerId
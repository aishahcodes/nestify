import React, {useEffect, useRef, useState} from 'react'
import {useOutletContext} from "react-router";
import {CheckCircle2, ImageIcon, UploadIcon} from "lucide-react";
import {PROGRESS_INTERVAL_MS, PROGRESS_STEP, REDIRECT_DELAY_MS} from "../lib/constants";

type UploadProps = {
    onComplete?: (base64: string) => Promise<boolean | void> | boolean | void;
}

const Upload = ({onComplete}: UploadProps) => {
    const [file, setFile] = useState<File |null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);

    const { isSignedIn } = useOutletContext<AuthContext>();
    const isSignedInRef = useRef(isSignedIn);
    const readerRef = useRef<FileReader | null>(null);
    const intervalRef = useRef<number | null>(null);
    const redirectTimeoutRef = useRef<number | null>(null);

    isSignedInRef.current = isSignedIn;

    useEffect(() => {
        if (isSignedIn) return;

        setIsDragging(false);
        if (readerRef.current?.readyState === FileReader.LOADING) {
            readerRef.current.abort();
        }
        readerRef.current = null;
        if (intervalRef.current !== null) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (redirectTimeoutRef.current !== null) {
            window.clearTimeout(redirectTimeoutRef.current);
            redirectTimeoutRef.current = null;
        }
        setFile(null);
        setProgress(0);
        setError(null);
    }, [isSignedIn]);

    useEffect(() => () => {
        readerRef.current?.abort();
        if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
        if (redirectTimeoutRef.current !== null) window.clearTimeout(redirectTimeoutRef.current);
    }, []);

    const processFile = (selectedFile: File) => {
        if (!isSignedInRef.current) return;

        setFile(selectedFile);
        setProgress(0);
        setError(null);

        const reader = new FileReader();
        readerRef.current = reader;
        reader.onload = () => {
            if (readerRef.current === reader) readerRef.current = null;
            if (!isSignedInRef.current || typeof reader.result !== "string") return;

            const base64 = reader.result;
            let currentProgress = 0;
            const intervalId = window.setInterval(() => {
                if (!isSignedInRef.current) {
                    window.clearInterval(intervalId);
                    if (intervalRef.current === intervalId) intervalRef.current = null;
                    return;
                }

                currentProgress = Math.min(currentProgress + PROGRESS_STEP, 100);
                setProgress(currentProgress);

                if (currentProgress === 100) {
                    window.clearInterval(intervalId);
                    if (intervalRef.current === intervalId) intervalRef.current = null;
                    redirectTimeoutRef.current = window.setTimeout(() => {
                        redirectTimeoutRef.current = null;
                        if (isSignedInRef.current) void completeUpload(base64);
                    }, REDIRECT_DELAY_MS);
                }
            }, PROGRESS_INTERVAL_MS);
            intervalRef.current = intervalId;
        };
        reader.onerror = () => {
            if (readerRef.current !== reader) return;
            readerRef.current = null;
            setFile(null);
            setProgress(0);
            setError("Unable to read this file. Please try again.");
        };
        reader.readAsDataURL(selectedFile);
    };

    const completeUpload = async (base64: string) => {
        try {
            const completed = await onComplete?.(base64);
            if (completed === false && isSignedInRef.current) {
                setFile(null);
                setProgress(0);
                setError("Unable to upload this file. Please try again.");
            }
        } catch {
            if (!isSignedInRef.current) return;
            setFile(null);
            setProgress(0);
            setError("Unable to upload this file. Please try again.");
        }
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!isSignedInRef.current || !selectedFile) return;
        processFile(selectedFile);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        if (isSignedInRef.current) setIsDragging(true);
    };

    const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setIsDragging(false);
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);
        if (!isSignedInRef.current) return;

        const droppedFile = event.dataTransfer.files[0];
        const allowedTypes = ['image/jpeg', 'image/png'];
        if (droppedFile && allowedTypes.includes(droppedFile.type)) {
            processFile(droppedFile);
        }
    };

    return (
        <div className="upload">
            {!file ?(
                <div
                    className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        className="drop-input"
                        accept=".jpg,.jpeg,.png,.webp"
                        disabled={!isSignedIn}
                        onChange={handleChange}
                    />
                    <div className="drop-content">
                        <div className="drop-icon">
                            <UploadIcon size={20} />
                        </div>
                        <p>
                            {isSignedIn ? (
                                "Click to upload or just drag and drop"
                            ): ("Sign in or sign up with Puter to upload")}
                        </p>
                        <p className="help">Maximum file size 50 MB.</p>
                        {error && <p className="text-red-600" role="alert">{error}</p>}
                    </div>
                </div>
            ) : (
                <div className="upload-status">
                  <div className="status-content">
                     <div className="status-icon">
                         {progress == 100? (
                             <CheckCircle2 className="check" />
                         ): (
                             <ImageIcon className="image" />
                         )}
                     </div>
                      <h3>{file.name}</h3>

                      <div className="progress">
                          <div className="bar" style={{width: `${progress}%`}} />
                      </div>

                      <p className="status-text">
                          {progress < 100 ? 'Analyzing Floor Plan ...' : 'Redirecting ...'}
                      </p>
                  </div>
                </div>
            )}

        </div>
    )
}
export default Upload



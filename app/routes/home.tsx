import type { Route } from "./+types/home";
import Navbar from "../../components/Navbar";
import {ArrowRight, ArrowUpRight} from "lucide-react";
import Button from "../../components/ui/Button";
import {Layers} from "lucide-react";
import { Clock } from "lucide-react";
import Upload from "../../components/Upload";
import {Link, useNavigate, useOutletContext} from "react-router";
import { useEffect, useRef, useState } from "react";
import { createProject, getProjects } from "../../lib/puter.action";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export default function Home() {
    const navigate = useNavigate();
    const { isSignedIn, userId } = useOutletContext<AuthContext>();
    const currentIdentity = isSignedIn ? userId : null;
    const [projects, setProjects] = useState<DesignItem[]>([]);
    const isCreatingProjectRef = useRef(false);
    const currentIdentityRef = useRef(currentIdentity);

    currentIdentityRef.current = currentIdentity;

    useEffect(() => {
        let isCurrent = true;
        setProjects([]);

        if (currentIdentity) {
            void getProjects().then((items) => {
                if (isCurrent && currentIdentityRef.current === currentIdentity) {
                    setProjects(items);
                }
            });
        }

        return () => {
            isCurrent = false;
        };
    }, [currentIdentity]);

    const handleUploadComplete = async (base64Image: string) => {

        if (isCreatingProjectRef.current) return false;
        isCreatingProjectRef.current = true;

        try {
              const newId = Date.now().toString();
              const name = `Residence ${newId}`;

              const newItem = {
              id: newId, name, sourceImage: base64Image,
              renderedImage: undefined,
              timestamp: Date.now(),

              }
              const saved = await createProject({ item: newItem, visibility: 'private'});

              if(!saved) {
              console.error("Failed to create project");
              return false;
              }

            setProjects((prev) => [saved, ...prev]);

              navigate(`/visualizer/${newId}`, {
              state: {
              projectId: newId,
              initialImage: saved.sourceImage,
              initialRendered: saved.renderedImage || null,
              name,
              timestamp: saved.timestamp
              }
              });

            return true;
        } finally {
            isCreatingProjectRef.current = false;
        }
    };
  return (
      <div className="home">
        <Navbar/>
       <section className="hero">
          <div className="announce">
              <div className="dot">
                 <div className="pulse"></div>
              </div>

              <p> Introducing Nestify 2.0</p>
          </div>
           <h1>Build beautiful spaces at the speed of thought with <span className="brand-name">Nestify.
           </span>
           </h1>


           <p className="subtitle">
               Nestify is an AI-first design environment that helps you visualize,render, and ship,
               architectural projects faster than ever.
           </p>

           <div className="actions">
               <a href="#upload" className="cta">
                   Start Building <ArrowRight
                   className="icon" />
               </a>
               <Button variant="outline" size="lg"
                       className="demo">
                   Watch Demo
               </Button>
           </div>
           <div id="upload" className="upload-shell">
               <div className="grid-overlay"/>

               <div className="upload-card">
                   <div className="upload-head">
                       <div className="upload-icon">
                           <Layers className="icon" />
                       </div>

                       <h3>Upload your floor plan</h3>
                       <p>Supports JPG, PNG, formats upto 10 MB</p>
                   </div>

                   <Upload onComplete={handleUploadComplete}
                   />
               </div>
           </div>
       </section>

          <section className="projects">
              <div className="section-inner">
                  <div className="section-head">
                      <div className="copy">
                          <h2>Projects</h2>
                          <p>Your Latest work and
                              shared community projects all
                              in one place.</p>
                      </div>
                  </div>

                  <div className="projects-grid">
                      {projects.map(({ id, name, renderedImage, sourceImage, timestamp }) => (
                          <Link key={id} to={`/visualizer/${id}`} className="project-card group">
                           <div className="preview">
                          <img
                              src= {renderedImage || sourceImage}
                              alt="Project"
                          />

                          <div className="badge">
                              <span>Community</span>
                          </div>
                          </div>

                          <div className="card-body">
                          <div>
                              <h3>{name}</h3>

                              <div className="meta">
                                  <Clock size={12} />
                                  <span>{new Date(timestamp).toLocaleDateString()}</span>
                                  <span> By ZK interiors</span>
                              </div>
                          </div>
                          <div className="arrow">
                              <ArrowUpRight size={18} />
                          </div>
                           </div>
                          </Link>
                      ))}
                  </div>
              </div>
          </section>
      </div>
  )
}

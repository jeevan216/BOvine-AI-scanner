import { useState } from "react";
import Header from "@/components/Header";
import Dashboard from "@/components/Dashboard";
import BreedRecognition from "@/components/BreedRecognition";
import ATCScoring from "@/components/ATCScoring";
import ARGuidance from "@/components/ARGuidance";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { analyzeAnimalImage, BreedData, PhysicalParameter } from "@/lib/gemini";

type AppState = "dashboard" | "results";

const Index = () => {
  const [currentState, setCurrentState] = useState<AppState>("dashboard");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [breedData, setBreedData] = useState<BreedData | null>(null);
  const [atcScoringData, setAtcScoringData] = useState<PhysicalParameter[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showARGuidance, setShowARGuidance] = useState(false);

  const handleStartScan = () => {
    setCurrentState("results");
    setCapturedImage(null);
    setBreedData(null);
    setAtcScoringData(null);
    setError(null);
    toast.info("Camera interface activated");
  };

  const handleImageCapture = async (imageData: string) => {
    setCapturedImage(imageData);
    setLoading(true);
    setError(null);

    try {
      const result = await analyzeAnimalImage(imageData);
      setBreedData(result.breedData);
      toast.success("Breed recognized!");
      setAtcScoringData(result.parameters);
      toast.success("ATC scoring complete!");
    } catch (err) {
      console.error(err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Failed to analyze the image. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToDashboard = () => {
    setCurrentState("dashboard");
    setCapturedImage(null);
    setBreedData(null);
    setAtcScoringData(null);
    setError(null);
  };

  const handleShowAR = () => setShowARGuidance(true);
  const handleCloseAR = () => setShowARGuidance(false);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-6">
        {currentState !== "dashboard" && (
          <div className="mb-6">
            <Button 
              variant="ghost" 
              onClick={handleBackToDashboard}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        )}

        {currentState === "dashboard" && (
          <Dashboard onStartScan={handleStartScan} />
        )}

        {currentState === "results" && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <BreedRecognition 
                imageData={capturedImage}
                breedData={breedData}
                loading={loading}
                error={error}
                onImageCapture={handleImageCapture}
                onClose={handleBackToDashboard}
              />
              <ATCScoring 
                breedType={breedData?.breed}
                parameters={atcScoringData}
                analysisComplete={!!breedData && !!atcScoringData}
                onShowAR={handleShowAR}
              />
            </div>
          </div>
        )}

        {showARGuidance && capturedImage && atcScoringData && (
          <ARGuidance 
            imageData={capturedImage}
            atcScoringData={atcScoringData}
            onClose={handleCloseAR}
          />
        )}
      </main>

      <footer className="border-t border-border bg-card/50 backdrop-blur-sm mt-12">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Animal Type Classification System - Powered by AI
            </p>
            <div className="flex items-center space-x-4 mt-2 sm:mt-0">
              <span className="text-xs text-muted-foreground">
                Version 1.0 | Connected to BPA
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;

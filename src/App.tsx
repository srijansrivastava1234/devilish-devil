import React from "react";
import { Routes, Route } from "react-router";
import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import PlayPage from "@/pages/Play";
import Leaderboard from "@/pages/Leaderboard";
import LevelEditor from "@/pages/LevelEditor";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/play" element={<PlayPage />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      <Route path="/editor" element={<LevelEditor />} />
    </Routes>
  );
}

export default App;

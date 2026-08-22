import React from "react";
import { Routes, Route } from "react-router";
import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import PlayPage from "@/pages/Play";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/play" element={<PlayPage />} />
    </Routes>
  );
}

export default App;

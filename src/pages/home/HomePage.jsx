import React from "react";
import { Header } from "@/components/layout/Header/Header";
import { Main } from "@/components/layout/Main/Main";
import { Footer } from "@/components/layout/Footer/Footer";
export function HomePage({ onLogin, onRegister }) {
    return (
        <div className="min-h-screen w-full">
            {/* =====================================
                HEADER
            ===================================== */}
            <Header
                onLogin={onLogin}
                onRegister={onRegister}
            />
            {/* =====================================
                MAIN
            ===================================== */}
            <Main />
            {/* =====================================
                FOOTER
            ===================================== */}
            <Footer />

        </div>
    );
}



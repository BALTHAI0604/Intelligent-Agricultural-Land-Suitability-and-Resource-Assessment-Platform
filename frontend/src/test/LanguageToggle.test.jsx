import { describe, expect, it, afterAll } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

import i18n from "../i18n";
import LanguageToggle from "../components/LanguageToggle";
import { AuthProvider } from "../context/AuthContext";

describe("LanguageToggle", () => {
  afterAll(async () => {
    await i18n.changeLanguage("ta");
  });

  it("switches the whole UI language from Tamil to English and back", async () => {
    await i18n.changeLanguage("ta");

    render(
      <AuthProvider>
        <LanguageToggle />
      </AuthProvider>
    );

    const tamilButton = screen.getByRole("button", { name: "தமிழ்" });
    const englishButton = screen.getByRole("button", { name: "English" });

    expect(tamilButton).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(englishButton);
    await waitFor(() => expect(i18n.language).toBe("en"));
    expect(englishButton).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(tamilButton);
    await waitFor(() => expect(i18n.language).toBe("ta"));
    expect(tamilButton).toHaveAttribute("aria-pressed", "true");
  });
});

import { I18nextProvider } from "react-i18next";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { AI_PROVIDER_PRESETS } from "../../services/ai/presets";
import { useAiStore } from "../../stores/useAiStore";
import { AiPanel } from "./AiPanel";

vi.mock("../../services/ai", () => ({ testAiProviderConnection: vi.fn() }));

function renderPanel() {
  return render(
    <I18nextProvider i18n={i18n}>
      <AiPanel onClose={vi.fn()} />
    </I18nextProvider>,
  );
}

describe("AiPanel provider presets", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    useAiStore.setState({ providers: [], activeProviderId: null, keys: {} });
  });

  it("lists the domestic providers by default and saves the picked preset with its key", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Select a provider" }));
    for (const preset of AI_PROVIDER_PRESETS) {
      expect(screen.getByRole("option", { name: `${preset.name} · ${preset.model} (preset)` })).toBeInTheDocument();
    }

    await user.click(screen.getByRole("option", { name: "DeepSeek · deepseek-chat (preset)" }));
    expect(screen.getByLabelText("Provider name")).toHaveValue("DeepSeek");
    expect(screen.getByLabelText("API base URL")).toHaveValue("https://api.deepseek.com/v1");
    expect(screen.getByLabelText("Model ID")).toHaveValue("deepseek-chat");

    await user.type(screen.getByLabelText("API key"), "sk-test");
    await user.click(screen.getByRole("button", { name: "Save" }));

    const state = useAiStore.getState();
    expect(state.activeProviderId).toBe("preset-deepseek");
    expect(state.providers).toEqual([
      expect.objectContaining({ id: "preset-deepseek", name: "DeepSeek", baseUrl: "https://api.deepseek.com/v1" }),
    ]);
    expect(state.keys["preset-deepseek"]).toBe("sk-test");
  });
});

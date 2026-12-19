"""PDF report generation with Tamil text shaping.

The HTML is rendered by headless Chromium (Playwright), which performs proper
Tamil shaping through HarfBuzz. The Noto Sans Tamil font is embedded in the
document, so Tamil characters render correctly in the downloaded PDF.
"""

from __future__ import annotations

import base64
import html
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from ..config import settings


class PdfUnavailable(RuntimeError):
    pass


def _font_data_uri() -> str:
    if not settings.pdf_font_path.exists():
        return ""
    encoded = base64.b64encode(settings.pdf_font_path.read_bytes()).decode("ascii")
    return f"data:font/ttf;base64,{encoded}"


def _clean(value: Any) -> str:
    if value is None:
        return "—"
    return html.escape(str(value))


def _bilingual(item: dict | str, lang: str, en_key: str = "en", ta_key: str = "ta") -> str:
    if isinstance(item, str):
        return item
    return str(item.get(ta_key if lang == "ta" else en_key) or "")


def _bar(label: str, value: float, maximum: float, unit: str, color: str = "#2f7d4f") -> str:
    pct = max(0.0, min(100.0, (value / maximum) * 100 if maximum else 0))
    return f"""
    <div class="bar-row">
      <div class="bar-label">{_clean(label)}</div>
      <div class="bar-track"><div class="bar-fill" style="width:{pct:.1f}%;background:{color}"></div></div>
      <div class="bar-value">{_clean(f"{value:g}")} {_clean(unit)}</div>
    </div>"""


def build_report_html(snapshot: dict, lang: str) -> str:
    def t(en: str, ta: str) -> str:
        return ta if lang == "ta" else en

    font_uri = _font_data_uri()
    farmer = snapshot.get("farmer") or {}
    land = snapshot.get("land") or {}
    soil = snapshot.get("soil") or {}
    soil_result = soil.get("result_json") or {}
    climate = snapshot.get("climate") or {}
    climate_result = climate.get("result_json") or {}
    water = snapshot.get("water") or {}
    water_result = water.get("result_json") or {}
    recommendation = snapshot.get("recommendation") or {}
    rec_payload = recommendation.get("recommended_crops") or {}
    crops = rec_payload.get("crops") or []
    suitability = snapshot.get("suitability") or {}
    suit_result = suitability.get("result_json") or {}
    breakdown = suit_result.get("score_breakdown") or {}
    crop_advice = suit_result.get("crop_advice") or {}
    model = snapshot.get("model") or {}
    generated_at = snapshot.get("generated_at") or datetime.now(timezone.utc).isoformat()

    score = float(suitability.get("overall_score") or 0)
    category = str(suitability.get("category") or "N")
    category_label = _bilingual(
        suit_result.get("category_label") or {}, lang
    ) or category
    circumference = 2 * 3.14159265 * 46
    dash = circumference * (100 - max(0, min(100, score))) / 100
    gauge_color = {"S1": "#1f7a45", "S2": "#6a9e3f", "S3": "#d0872c", "N": "#b34034"}.get(category, "#6b7280")

    nutrient_rows = "".join(
        [
            _bar(t("Nitrogen (N)", "தழைச்சத்து (N)"), float(soil.get("nitrogen") or 0), 600, "kg/ha"),
            _bar(t("Phosphorus (P)", "மணிச்சத்து (P)"), float(soil.get("phosphorus") or 0), 60, "kg/ha"),
            _bar(t("Potassium (K)", "சாம்பல் சத்து (K)"), float(soil.get("potassium") or 0), 400, "kg/ha"),
        ]
    )
    ph_value = float(soil.get("ph") or 0)
    oc_value = soil.get("organic_carbon")

    component_rows = "".join(
        [
            _bar(t("Soil", "மண்"), float(breakdown.get("soil") or 0), 100, "/100"),
            _bar(t("Climate", "காலநிலை"), float(breakdown.get("climate") or 0), 100, "/100"),
            _bar(t("Water", "நீர்"), float(breakdown.get("water") or 0), 100, "/100"),
            _bar(t("Geography", "நில அமைப்பு"), float(breakdown.get("geography") or 0), 100, "/100"),
        ]
    )

    def bullet_list(items: list[dict] | None, empty_en: str, empty_ta: str) -> str:
        if not items:
            return f"<p class='muted'>{_clean(t(empty_en, empty_ta))}</p>"
        lis = "".join(f"<li>{_clean(_bilingual(i, lang))}</li>" for i in items)
        return f"<ul>{lis}</ul>"

    soil_suggestions = bullet_list(
        soil_result.get("suggestions"), "No specific soil action recorded.", "குறிப்பிட்ட மண் நடவடிக்கை இல்லை."
    )
    climate_warnings = bullet_list(
        climate_result.get("warnings"), "No climate warning at the recorded values.", "பதிவு செய்யப்பட்ட மதிப்புகளில் காலநிலை எச்சரிக்கை இல்லை."
    )
    water_suggestions = bullet_list(
        water_result.get("suggestions"), "No specific water action recorded.", "குறிப்பிட்ட நீர் நடவடிக்கை இல்லை."
    )
    limitations = bullet_list(
        suitability.get("limitations"), "No major limiting factor identified from the available data.", "கிடைத்த தரவில் பெரிய தடையாகும் காரணி இல்லை."
    )
    improvements = bullet_list(
        suitability.get("improvements"), "Continue current good practices.", "தற்போதைய நல்ல பயிற்சிகளைத் தொடரவும்."
    )

    crop_cards = ""
    for crop in crops:
        name = crop.get("name_ta") if lang == "ta" else crop.get("name_en")
        season = crop.get("season_ta") if lang == "ta" else crop.get("season_en")
        water_text = crop.get("water_ta") if lang == "ta" else crop.get("water_en")
        description = crop.get("description_ta") if lang == "ta" else crop.get("description_en")
        crop_cards += f"""
        <div class="crop-card">
          <div class="crop-head"><strong>{_clean(name)}</strong><span>{_clean(crop.get("score_percent", 0))}%</span></div>
          <p>{_clean(description)}</p>
          <p class="small"><b>{_clean(t("Season", "பட்டம்"))}:</b> {_clean(season)}</p>
          <p class="small"><b>{_clean(t("Water", "நீர்"))}:</b> {_clean(water_text)}</p>
        </div>"""
    if not crop_cards:
        crop_cards = f"<p class='muted'>{_clean(t('No crop recommendation has been generated yet.', 'இன்னும் பயிர் பரிந்துரை உருவாக்கப்படவில்லை.'))}</p>"

    def row(label_en: str, label_ta: str, value: Any) -> str:
        return f"<tr><th>{_clean(t(label_en, label_ta))}</th><td>{_clean(value)}</td></tr>"

    soil_deficiency = ", ".join(
        _bilingual(d, lang) for d in (soil_result.get("deficiencies") or [])
    ) or t("None identified", "எதுவும் கண்டறியப்படவில்லை")

    report_date = generated_at[:10] if isinstance(generated_at, str) else str(generated_at)
    lang_label = "தமிழ்" if lang == "ta" else "English"

    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8" />
<style>
  @font-face {{
    font-family: 'NotoTamil';
    src: url('{font_uri}') format('truetype');
    font-weight: 100 900;
  }}
  * {{ box-sizing: border-box; }}
  body {{ font-family: 'NotoTamil', 'Noto Sans', Arial, sans-serif; color:#1f2a24; margin:0; padding:0; font-size:11px; line-height:1.55; }}
  .page {{ padding: 26px 30px 36px; }}
  .header {{ display:flex; justify-content:space-between; align-items:flex-start; border-bottom:3px solid #1f6f43; padding-bottom:12px; margin-bottom:18px; }}
  .brand {{ display:flex; gap:10px; align-items:center; }}
  .logo {{ width:40px; height:40px; border-radius:20px; background:#1f6f43; color:#fff; display:flex; align-items:center; justify-content:center; font-size:20px; }}
  h1 {{ font-size:18px; margin:0; color:#174d2e; }}
  h2 {{ font-size:13px; margin:18px 0 8px; color:#174d2e; border-left:4px solid #7fa650; padding-left:8px; }}
  .subtitle {{ color:#5b6b60; font-size:10px; margin-top:2px; }}
  .meta {{ text-align:right; font-size:10px; color:#5b6b60; }}
  table {{ width:100%; border-collapse:collapse; margin-bottom:8px; }}
  th, td {{ text-align:left; padding:5px 7px; border-bottom:1px solid #e5e7e3; vertical-align:top; font-size:10.5px; }}
  th {{ width:34%; color:#4a5b50; font-weight:600; }}
  .grid {{ display:flex; gap:14px; }}
  .col {{ flex:1; }}
  .card {{ border:1px solid #dfe6db; border-radius:8px; padding:10px 12px; background:#fbfdf9; }}
  .summary {{ display:flex; gap:16px; align-items:center; background:#f3f8ef; border:1px solid #dbe7d2; border-radius:10px; padding:12px 16px; margin-bottom:6px; }}
  .gauge {{ width:110px; height:110px; flex:0 0 110px; }}
  .summary-text h3 {{ margin:0 0 4px; font-size:16px; color:#174d2e; }}
  .summary-text p {{ margin:2px 0; }}
  .badge {{ display:inline-block; padding:2px 9px; border-radius:11px; color:#fff; font-size:10px; background:{gauge_color}; }}
  .bar-row {{ display:flex; align-items:center; gap:7px; margin:4px 0; }}
  .bar-label {{ width:42%; font-size:10px; color:#38463d; }}
  .bar-track {{ flex:1; height:8px; background:#e8eee4; border-radius:4px; overflow:hidden; }}
  .bar-fill {{ height:8px; border-radius:4px; }}
  .bar-value {{ width:56px; text-align:right; font-size:9.5px; color:#4a5b50; }}
  .crop-grid {{ display:flex; gap:10px; }}
  .crop-card {{ flex:1; border:1px solid #dfe6db; border-top:3px solid #2f7d4f; border-radius:7px; padding:9px; background:#fcfdfb; }}
  .crop-head {{ display:flex; justify-content:space-between; color:#174d2e; font-size:11.5px; margin-bottom:4px; }}
  .crop-card p {{ margin:2px 0; font-size:9.5px; }}
  .small {{ color:#5b6b60; }}
  .muted {{ color:#7a887f; font-style:italic; }}
  ul {{ margin:3px 0 3px 16px; padding:0; }}
  li {{ margin:2px 0; }}
  .notice {{ background:#fff8e6; border:1px solid #edd9a3; border-radius:7px; padding:8px 10px; margin-top:8px; font-size:9.5px; }}
  .footer {{ margin-top:18px; border-top:1px solid #dfe6db; padding-top:7px; color:#7a887f; font-size:8.5px; }}
  .avoid-break {{ page-break-inside: avoid; }}
  .two-col {{ display:flex; gap:14px; }}
  .two-col > div {{ flex:1; }}
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="brand">
      <div class="logo">🌿</div>
      <div>
        <h1>{_clean(t("Agricultural Land Suitability Report", "வேளாண் நிலத் தகுதி அறிக்கை"))}</h1>
        <div class="subtitle">{_clean(t("Intelligent Agricultural Land Suitability and Resource Assessment Platform", "நுண்ணறிவு வேளாண் நிலத் தகுதி மற்றும் வள மதிப்பீட்டு தளம்"))}</div>
      </div>
    </div>
    <div class="meta">
      <div>{_clean(t("Report", "அறிக்கை"))} #{_clean(snapshot.get("report_id", "—"))}</div>
      <div>{_clean(t("Date", "தேதி"))}: {_clean(report_date)}</div>
      <div>{_clean(t("Language", "மொழி"))}: {_clean(lang_label)}</div>
    </div>
  </div>

  <div class="two-col">
    <div>
      <h2>{_clean(t("Farmer details", "விவசாயி விவரங்கள்"))}</h2>
      <table>
        {row("Name", "பெயர்", farmer.get("full_name"))}
        {row("Mobile", "கைபேசி", farmer.get("mobile_number"))}
        {row("District", "மாவட்டம்", farmer.get("district"))}
        {row("Village", "கிராமம்", farmer.get("village"))}
      </table>
    </div>
    <div>
      <h2>{_clean(t("Land details", "நில விவரங்கள்"))}</h2>
      <table>
        {row("Land name", "நிலப் பெயர்", land.get("land_name"))}
        {row("Location", "இடம்", f"{land.get('village', '')}, {land.get('taluk', '')}, {land.get('district', '')}")}
        {row("Area", "பரப்பளவு", f"{land.get('land_area', '—')} {land.get('area_unit', '')}")}
        {row("GPS", "GPS", f"{land.get('latitude', '—')}, {land.get('longitude', '—')}")}
        {row("Soil / irrigation", "மண் / பாசனம்", f"{land.get('soil_type', '—')} / {land.get('irrigation_source', '—')}")}
      </table>
    </div>
  </div>

  <div class="summary avoid-break">
    <svg class="gauge" viewBox="0 0 110 110">
      <circle cx="55" cy="55" r="46" fill="none" stroke="#e4ecdf" stroke-width="11"/>
      <circle cx="55" cy="55" r="46" fill="none" stroke="{gauge_color}" stroke-width="11"
        stroke-dasharray="{circumference:.2f}" stroke-dashoffset="{dash:.2f}" stroke-linecap="round"
        transform="rotate(-90 55 55)"/>
      <text x="55" y="59" text-anchor="middle" font-size="24" font-weight="700" fill="#174d2e">{score:.0f}</text>
      <text x="55" y="73" text-anchor="middle" font-size="8" fill="#5b6b60">/100</text>
    </svg>
    <div class="summary-text">
      <h3>{_clean(t("Overall land suitability", "ஒட்டுமொத்த நிலத் தகுதி"))}</h3>
      <p><span class="badge">{_clean(category_label)}</span></p>
      <p><b>{_clean(t("Crop assessed", "மதிப்பிடப்பட்ட பயிர்"))}:</b> {_clean(suitability.get("crop_name") or _bilingual(suit_result.get("crop") or {}, lang) or t("Not selected", "தேர்ந்தெடுக்கப்படவில்லை"))}</p>
      <p class="small">{_clean(t("Rule-based screening score — not a validated field trial result.", "விதி அடிப்படை மதிப்பீட்டு மதிப்பெண் — அளவீட்டு வயல் ஆய்வு முடிவு அல்ல."))}</p>
    </div>
  </div>

  <div class="two-col avoid-break">
    <div>
      <h2>{_clean(t("Soil analysis", "மண் பகுப்பாய்வு"))}</h2>
      <p>{_clean(t("Soil type", "மண் வகை"))}: <b>{_clean(soil.get("soil_type"))}</b> · pH <b>{_clean(ph_value)}</b> · {_clean(t("Moisture", "ஈரப்பதம்"))} <b>{_clean(soil.get("moisture"))}%</b></p>
      {nutrient_rows}
      {_bar(t("pH", "pH"), ph_value, 14, "", "#6a9e3f")}
      {_bar(t("Organic carbon", "கரிமக் கார்பன்"), float(oc_value or 0), 2, "%", "#9a7b4f") if oc_value is not None else "<p class='muted'>" + _clean(t("Organic carbon not measured.", "கரிமக் கார்பன் அளவிடப்படவில்லை.")) + "</p>"}
      <p><b>{_clean(t("Fertility", "மண் வளம்"))}:</b> {_clean(_bilingual(soil_result.get("condition") or {}, lang))} ({_clean(soil.get("fertility_score"))}/100)</p>
      <p><b>{_clean(t("Deficiencies", "குறைபாடுகள்"))}:</b> {_clean(soil_deficiency)}</p>
    </div>
    <div>
      <h2>{_clean(t("Climate analysis", "காலநிலை பகுப்பாய்வு"))}</h2>
      <table>
        {row("Temperature", "வெப்பநிலை", f"{climate.get('temperature', '—')} °C")}
        {row("Humidity", "ஈரப்பதம்", f"{climate.get('humidity', '—')} %")}
        {row("Rainfall", "மழைப்பொழிவு", f"{climate.get('rainfall', '—')} mm")}
        {row("Season", "பட்டம்", _bilingual(climate_result.get("season") or {}, lang) or climate.get("season"))}
        {row("Data source", "தரவு ஆதாரம்", climate.get("weather_source"))}
      </table>
      <p><b>{_clean(t("Climate status", "காலநிலை நிலை"))}:</b> {_clean(_bilingual(climate_result.get("status_label") or {}, lang))}</p>
      {climate_warnings}
    </div>
  </div>

  <div class="avoid-break">
    <h2>{_clean(t("Water resource assessment", "நீர் வள மதிப்பீடு"))}</h2>
    <div class="two-col">
      <div>
        <table>
          {row("Availability", "கிடைக்கும் அளவு", _bilingual(water_result.get("availability_label") or {}, lang) or water.get("water_availability"))}
          {row("Source", "ஆதாரம்", water.get("irrigation_source"))}
          {row("Method", "முறை", water.get("irrigation_method"))}
          {row("Rainfall", "மழைப்பொழிவு", f"{water.get('rainfall', '—')} mm")}
          {row("Score / risk", "மதிப்பெண் / ஆபத்து", f"{water.get('score', '—')}/100 · {_bilingual(water_result.get('risk_label') or {}, lang)}")}
        </table>
      </div>
      <div>
        {water_suggestions}
        <p class="muted">{_clean(_bilingual(water_result.get("disclaimer") or {}, lang))}</p>
      </div>
    </div>
  </div>

  <div class="avoid-break">
    <h2>{_clean(t("AI crop recommendation", "AI பயிர் பரிந்துரை"))}</h2>
    <p class="small">{_clean(t("Random Forest top 3 crops for the recorded soil and climate values.", "பதிவு செய்யப்பட்ட மண் மற்றும் காலநிலை மதிப்புகளுக்கான Random Forest முதல் 3 பயிர்கள்."))}
      {_clean(t("Model", "மாதிரி"))}: {_clean(recommendation.get("model_name") or model.get("name"))}
      · {_clean(t("Test accuracy", "சோதனை துல்லியம்"))}: {_clean(round(float(recommendation.get("model_accuracy") or model.get("accuracy") or 0) * 100, 2))}%</p>
    <div class="crop-grid">{crop_cards}</div>
    <p class="muted">{_clean(rec_payload.get("note_ta") if lang == "ta" else rec_payload.get("note_en"))}</p>
  </div>

  <div class="two-col avoid-break">
    <div>
      <h2>{_clean(t("Suitability components", "தகுதி கூறுகள்"))}</h2>
      {component_rows}
      <p class="small">{_clean(t("Soil 35% · Climate 30% · Water 25% · Geography 10%", "மண் 35% · காலநிலை 30% · நீர் 25% · நில அமைப்பு 10%"))}</p>
    </div>
    <div>
      <h2>{_clean(t("Crop guidance", "பயிர் வழிகாட்டல்"))}</h2>
      <p><b>{_clean(t("Season", "பட்டம்"))}:</b> {_clean(crop_advice.get("season_ta") if lang == "ta" else crop_advice.get("season_en"))}</p>
      <p><b>{_clean(t("Water", "நீர்"))}:</b> {_clean(crop_advice.get("water_ta") if lang == "ta" else crop_advice.get("water_en"))}</p>
      <p class="small">{_clean(t("General seasonal water need category, not an irrigation schedule.", "பொதுவான பருவகால நீர் தேவை வகை; பாசன அட்டவணை அல்ல."))}</p>
    </div>
  </div>

  <div class="two-col avoid-break">
    <div>
      <h2>{_clean(t("Major limiting factors", "முக்கிய தடைகள்"))}</h2>
      {limitations}
    </div>
    <div>
      <h2>{_clean(t("Recommended improvements", "பரிந்துரைக்கப்பட்ட மேம்பாடுகள்"))}</h2>
      {improvements}
    </div>
  </div>

  <h2>{_clean(t("Soil improvement suggestions", "மண் மேம்பாட்டு பரிந்துரைகள்"))}</h2>
  {soil_suggestions}

  <div class="notice">
    <b>{_clean(t("Data sources", "தரவு ஆதாரங்கள்"))}:</b>
    {_clean(t("Soil and water values were entered by the farmer; weather data (when used) comes from Open-Meteo; crop ranges come from the public crop recommendation dataset (2200 records); water and slope guidance is general FAO / ICAR-TNAU advisory information.", "மண் மற்றும் நீர் மதிப்புகள் விவசாயியால் உள்ளிடப்பட்டவை; வானிலை தரவு (பயன்படுத்தப்பட்டால்) Open-Meteo-விலிருந்து; பயிர் வரம்புகள் பொது பயிர் பரிந்துரை தரவிலிருந்து (2200 பதிவுகள்); நீர் மற்றும் சரிவு வழிகாட்டல் பொதுவான FAO / ICAR-TNAU ஆலோசனை தகவல்."))}
  </div>
  <div class="notice">
    <b>{_clean(t("Limitations", "வரம்புகள்"))}:</b>
    {_clean(t("The ML model supports only crops present in its training dataset (22 crops). Scores are model probabilities, not guarantees. The suitability score is a documented rule-based screening tool, not a scientific validation. Weather is regional/station data, not farm-level measurement. Soil values must be confirmed by a laboratory test. This report does not replace advice from a qualified agricultural officer.", "ML மாதிரி அதன் பயிற்சி தரவில் உள்ள 22 பயிர்களை மட்டுமே ஆதரிக்கிறது. மதிப்பெண்கள் மாதிரி நிகழ்தகவுகள்; உறுதி அல்ல. நிலத் தகுதி மதிப்பெண் விளக்கப்பட்ட விதி அடிப்படை கருவி; அறிவியல் சான்று அல்ல. வானிலை பிராந்திய/நிலைய தரவு; வயல் அளவீடு அல்ல. மண் மதிப்புகளை ஆய்வக பரிசோதனையில் உறுதிப்படுத்த வேண்டும். இந்த அறிக்கை தகுதியான வேளாண் அதிகாரியின் ஆலோசனைக்கு மாற்றல்ல."))}
  </div>

  <div class="footer">
    {_clean(t("Generated by the Intelligent Agricultural Land Suitability and Resource Assessment Platform on", "நுண்ணறிவு வேளாண் நிலத் தகுதி மற்றும் வள மதிப்பீட்டு தளத்தால் உருவாக்கப்பட்டது:"))} {_clean(generated_at[:19].replace("T", " "))} UTC
    · {_clean(t("This is a decision-support document.", "இது முடிவெடுக்கும் உதவி ஆவணம்."))}
  </div>
</div>
</body>
</html>"""


def _launch_browser(playwright):  # type: ignore[no-untyped-def]
    errors = []
    try:
        return playwright.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
    except Exception as exc:
        errors.append(str(exc))

    candidates = [settings.browser_executable, os.environ.get("BROWSER_EXECUTABLE")]
    if os.name == "nt":
        candidates += [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        ]
    for candidate in candidates:
        if candidate and Path(candidate).exists():
            try:
                return playwright.chromium.launch(
                    headless=True,
                    executable_path=candidate,
                    args=["--no-sandbox", "--disable-dev-shm-usage"],
                )
            except Exception as exc:
                errors.append(str(exc))

    raise PdfUnavailable(
        "PDF rendering is not available. Install the Chromium browser for Playwright with: "
        "python -m playwright install chromium. Details: " + " | ".join(errors[:2])
    )


def _footer_template(lang: str) -> str:
    font_uri = _font_data_uri()
    font_face = (
        f"@font-face{{font-family:'NotoTamil';src:url('{font_uri}') format('truetype');}}"
        if font_uri
        else ""
    )
    title = "விவசாய நிலத் தகுதி அறிக்கை" if lang == "ta" else "Agricultural Land Suitability Report"
    page_label = "பக்கம்" if lang == "ta" else "Page"
    return (
        f"<style>{font_face}</style>"
        "<div style='width:100%;font-family:NotoTamil,Arial,sans-serif;font-size:8px;color:#7a887f;"
        "padding:0 12mm;display:flex;justify-content:space-between;'>"
        f"<span>{html.escape(title)}</span>"
        f"<span>{html.escape(page_label)} <span class='pageNumber'></span> / "
        "<span class='totalPages'></span></span>"
        "</div>"
    )


def render_pdf(html_content: str, lang: str = "en") -> bytes:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise PdfUnavailable("Playwright is not installed. Run: pip install -r requirements.txt") from exc

    try:
        with sync_playwright() as playwright:
            browser = _launch_browser(playwright)
            try:
                page = browser.new_page()
                page.set_content(html_content, wait_until="load")
                page.wait_for_timeout(400)
                pdf = page.pdf(
                    format="A4",
                    print_background=True,
                    margin={"top": "12mm", "bottom": "14mm", "left": "10mm", "right": "10mm"},
                    display_header_footer=True,
                    header_template="<div></div>",
                    footer_template=_footer_template(lang),
                )
                return pdf
            finally:
                browser.close()
    except PdfUnavailable:
        raise
    except Exception as exc:
        raise PdfUnavailable(f"Could not generate the PDF report: {exc}") from exc

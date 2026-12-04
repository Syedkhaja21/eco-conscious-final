# Eco Conscious AI Module Integration Guide

> **Update (version 2):** the chat assistant now lives in `backend/app/ai/assistant.py` and can use
> Gemini, OpenRouter, NVIDIA NIM, OmniRoute or Ollama (`backend/app/ai/providers.py`, configured in
> `backend/.env`). Its project knowledge is in `backend/app/ai/knowledge/eco_conscious.md` – edit that file
> to teach it new facts. The structured `explain_issue()` helpers below are still used by the Air Quality
> page's "AI explanation" (Gemini).


## 1. Purpose

The `backend/app/ai/` module provides the Eco Conscious environmental AI assistant.

It uses Gemini to transform environmental context supplied by the application into a structured response that the frontend can display.

The AI module does **not** calculate environmental risk scores. Risk scores and risk levels come from the ML system.

---

## 2. AI Module Structure

```text
ai/
├── __init__.py
├── context.py
├── models.py
└── gemini_service.py
```

### `context.py`

Defines the input contract:

```python
EnvironmentalContext
```

Fields:

| Field                    | Type                | Required | Description                         |
| ------------------------ | ------------------- | -------- | ----------------------------------- |
| `issue`                  | `str`               | Yes      | Environmental issue being discussed |
| `location`               | `str \| None`       | No       | Relevant geographical location      |
| `question`               | `str`               | Yes      | User's environmental question       |
| `risk_score`             | `float \| None`     | No       | Risk score supplied by ML           |
| `risk_level`             | `str \| None`       | No       | Risk level supplied by ML           |
| `background_information` | `list[str] \| None` | No       | Trusted information from backend    |
| `sources`                | `list[str] \| None` | No       | Trusted sources from backend        |

### Input Validation

`EnvironmentalContext` validates the incoming data before it is sent to Gemini.

The following rules apply:

* `issue` must contain at least one character.
* `question` must contain at least one character.
* `risk_score`, when provided, must be between `0.0` and `1.0`.
* `location`, `risk_level`, `background_information`, and `sources` are optional.

---

## 3. AI Response Contract

The AI returns an `EnvironmentalExplanation`.

```text
EnvironmentalExplanation
├── summary
├── causes[]
├── impacts[]
├── solutions
│   ├── individual[]
│   ├── community[]
│   ├── government[]
│   └── industry[]
└── recommended_actions[]
```

The response is returned as structured JSON and validated using Pydantic.

### Response Fields

| Field                 | Type        | Description                                    |
| --------------------- | ----------- | ---------------------------------------------- |
| `summary`             | `str`       | Clear explanation of the environmental issue   |
| `causes`              | `list[str]` | Main causes of the issue                       |
| `impacts`             | `list[str]` | Effects on people, nature, and the environment |
| `solutions`           | `Solutions` | Solutions grouped by responsible stakeholder   |
| `recommended_actions` | `list[str]` | Practical actions recommended to the user      |

The `solutions` object contains four categories:

* `individual`
* `community`
* `government`
* `industry`

---

## 4. AI Modes

The module provides four public AI functions.

### Explain Issue

```python
from app.ai import explain_issue

response = explain_issue(context)
```

Use this when the user wants to understand an environmental issue, especially its causes and impacts.

### Answer Question

```python
from app.ai import answer_question

response = answer_question(context)
```

Use this when the user asks a direct environmental question.

### Generate Solutions

```python
from app.ai import generate_solutions

response = generate_solutions(context)
```

Use this when the user wants practical solutions or actions.

### Explain Simulation

```python
from app.ai import explain_simulation

response = explain_simulation(context)
```

Use this when the ML system has already produced a prediction or risk result and the user wants an explanation of that result.

---

## 5. Important ML/AI Responsibility

The ML system owns:

```text
risk_score
risk_level
```

The AI system only explains these values.

The AI must **not**:

* calculate a new risk score
* modify the ML risk score
* invent a risk level
* treat an ML estimate as a confirmed fact

Example:

```python
from app.ai.context import EnvironmentalContext

context = EnvironmentalContext(
    issue="Air pollution",
    location="Bengaluru",
    question="What does this prediction mean?",
    risk_score=0.72,
    risk_level="high"
)
```

Gemini should explain the supplied result rather than calculate another score.

If the ML system provides a prediction or risk estimate, the AI should describe it as a model output or estimate rather than as a guaranteed fact.

---

## 6. Backend Integration

The backend should construct an `EnvironmentalContext` from the available application and ML data.

Example:

```python
from app.ai import answer_question
from app.ai.context import EnvironmentalContext

context = EnvironmentalContext(
    issue="Air pollution",
    location="Bengaluru",
    question="What causes air pollution?",
    risk_score=0.72,
    risk_level="high",
    background_information=[
        "Air pollution can come from transportation, industry, and other sources."
    ],
    sources=[
        "WHO"
    ]
)

response = answer_question(context)
```

The returned object is an `EnvironmentalExplanation`.

For an API response, the backend can serialize it using:

```python
response.model_dump()
```

or:

```python
response.model_dump_json()
```

### Recommended Backend Flow

```text
User Request
     ↓
Backend API
     ↓
Retrieve application / ML data
     ↓
Create EnvironmentalContext
     ↓
Call AI function
     ↓
EnvironmentalExplanation
     ↓
Serialize response
     ↓
Frontend
```

The backend should be responsible for handling AI errors and returning an appropriate HTTP response to the frontend.

---

## 7. Public Imports

Backend developers should import AI functions from the `ai` package:

```python
from app.ai import (
    ask_gemini,
    explain_issue,
    answer_question,
    generate_solutions,
    explain_simulation,
)
```

They should not need to import implementation details directly from `gemini_service.py`.

The `backend/app/ai/__init__.py` file exposes the supported public functions.

---

## 8. Example Response

```json
{
  "summary": "Urban heat islands occur when cities become warmer than surrounding areas.",
  "causes": [
    "Concrete and asphalt absorb and retain heat.",
    "Limited vegetation reduces natural cooling."
  ],
  "impacts": [
    "Higher temperatures can increase heat stress.",
    "Urban ecosystems can be affected."
  ],
  "solutions": {
    "individual": [
      "Use shade and stay hydrated during very hot periods."
    ],
    "community": [
      "Increase tree cover and create shaded public spaces."
    ],
    "government": [
      "Develop urban cooling and heat-response plans."
    ],
    "industry": [
      "Use heat-reducing materials in buildings and infrastructure."
    ]
  },
  "recommended_actions": [
    "Increase vegetation around buildings.",
    "Use shaded or cooler surfaces where possible."
  ]
}
```

---

## 9. Environment Configuration

The AI module requires a Gemini API key.

The key should be stored in the local `.env` file:

```text
GEMINI_API_KEY=your_key_here
```

The `.env` file must **not** be committed to Git.

The repository provides `.env.example` as the configuration template:

```text
GEMINI_API_KEY=
MAPBOX_TOKEN=
SUPABASE_URL=
SUPABASE_ANON_KEY=
```

The application loads environment variables using `python-dotenv`.

Never place the actual Gemini API key directly in source code.

---

## 10. Validation and Error Handling

The AI module has been tested for:

* Python syntax
* `EnvironmentalContext` validation
* `EnvironmentalExplanation` validation
* Public AI function imports
* Four AI response modes
* Structured JSON response validation

### Input Validation

The following validation is enforced:

* `issue` cannot be empty.
* `question` cannot be empty.
* `risk_score`, when provided, must be between `0.0` and `1.0`.

Invalid input is rejected by Pydantic before the request is processed.

### Gemini API Errors

Gemini API client errors are caught by the AI service and converted into a clear `RuntimeError`.

Example:

```python
try:
    response = client.models.generate_content(...)
except ClientError as e:
    raise RuntimeError(f"Gemini API request failed: {e}") from e
```

### Invalid AI Responses

Gemini responses are validated against the `EnvironmentalExplanation` Pydantic model.

If Gemini returns a response that does not match the expected schema, the AI service raises a `RuntimeError`.

This prevents malformed AI responses from being silently passed to the backend or frontend.

The backend should handle these errors appropriately when exposing the AI through an API endpoint.

---

## 11. Integration Rule

The recommended Eco Conscious architecture is:

```text
Frontend
   ↓
Backend API
   ↓
Application / Database / ML Data
   ↓
EnvironmentalContext
   ↓
Eco Conscious AI
   ↓
EnvironmentalExplanation
   ↓
Backend API
   ↓
Frontend
```

### Responsibility Separation

**Backend**

Owns:

* application data
* database operations
* API endpoints
* construction of `EnvironmentalContext`
* error handling
* communication with the frontend

**ML System**

Owns:

* environmental risk prediction
* `risk_score`
* `risk_level`

**AI System**

Owns:

* explaining environmental issues
* answering environmental questions
* generating practical solutions
* explaining ML predictions
* producing structured environmental explanations

The AI should **not** replace the ML prediction system.

This separation should be maintained during backend and frontend integration.

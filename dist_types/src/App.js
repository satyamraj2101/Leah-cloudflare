import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useLeahMaster } from './hooks/useLeahMaster';
import NdaForm from './components/NdaForm';
export default function App() {
    const { intakeFieldGroups, templates, loading, error } = useLeahMaster();
    return (_jsxs(_Fragment, { children: [error && (_jsxs("div", { className: "error-banner", style: { margin: '0 auto 16px', maxWidth: 1060 }, children: ["\u26A0\uFE0F Failed to load form data: ", error, ". Please refresh the page."] })), _jsx(NdaForm, { intakeFieldGroups: intakeFieldGroups, templates: templates, loading: loading })] }));
}

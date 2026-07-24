import { useEffect, useState } from "react";

const API_BASE_URL =
    process.env.REACT_APP_API_BASE_URL ||
    `${window.location.protocol}//${window.location.hostname}:8000`;

/**
 * Fetches /common/master-data and returns live dropdown lists.
 *
 * Returns:
 *   departments: [{ department_id, department_name }]
 *   employees:   [{ employee_id, name }]
 *   assets:      [{ asset_id, asset_name }]
 *   loading:     boolean
 */
export function useMasterData() {
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/common/master-data`);
                if (!res.ok) throw new Error("Failed to load master data");
                const data = await res.json();
                if (!cancelled) {
                    setDepartments(Array.isArray(data.departments) ? data.departments : []);
                    setEmployees(Array.isArray(data.employees) ? data.employees : []);
                    setAssets(Array.isArray(data.assets) ? data.assets : []);
                }
            } catch {
                // silent — individual pages can show their own empty-state messages
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => { cancelled = true; };
    }, []);

    return { departments, employees, assets, loading };
}

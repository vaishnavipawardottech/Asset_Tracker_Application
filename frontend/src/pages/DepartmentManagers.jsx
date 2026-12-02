import DepartmentMembersPage from "../components/DepartmentMembersPage";
import { getDepartmentManagers } from "../services/departmentService";

const DepartmentManagers = () => (
    <DepartmentMembersPage
        memberType="managers"
        fetchMembers={getDepartmentManagers}
    />
);

export default DepartmentManagers;

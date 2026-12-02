import DepartmentMembersPage from "../components/DepartmentMembersPage";
import { getDepartmentEmployees } from "../services/departmentService";

const DepartmentEmployees = () => (
    <DepartmentMembersPage
        memberType="employees"
        fetchMembers={getDepartmentEmployees}
    />
);

export default DepartmentEmployees;

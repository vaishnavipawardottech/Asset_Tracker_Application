import RoleUserForm from "../components/RoleUserForm";
import { createEmployee } from "../services/employeeService";

const AddEmployee = () => (
    <RoleUserForm
        title="Employee"
        role="employee"
        createUser={createEmployee}
    />
);

export default AddEmployee;

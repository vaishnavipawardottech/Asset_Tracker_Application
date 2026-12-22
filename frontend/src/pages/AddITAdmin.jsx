import RoleUserForm from "../components/RoleUserForm";
import { createITAdmin } from "../services/userService";

const AddITAdmin = () => (
    <RoleUserForm
        title="IT Admin"
        role="it-admin"
        createUser={createITAdmin}
    />
);

export default AddITAdmin;

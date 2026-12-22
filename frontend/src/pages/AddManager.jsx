import RoleUserForm from "../components/RoleUserForm";
import { createManager } from "../services/userService";

const AddManager = () => (
    <RoleUserForm
        title="Manager"
        role="manager"
        createUser={createManager}
    />
);

export default AddManager;
